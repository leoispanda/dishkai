import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { link, lstat, mkdir, open, unlink } from "node:fs/promises";
import { join } from "node:path";

export function localDishGallery(root) {
  return localDishStore(root, "generated-dishes", /^dishkai:gallery:v1:([a-f0-9]{64})$/);
}

export function localDishGuides(root) {
  return localDishStore(root, "generated-guides", /^dishkai:guides:v1:([a-f0-9]{64})$/);
}

function localDishStore(root, folder, keyPattern) {
  async function recordPath(key, create) {
    const match = typeof key === "string" && keyPattern.exec(key);
    if (!match) throw new TypeError("Invalid generated dish key");
    let directory = root;
    for (const part of ["data", "private", folder]) {
      directory = join(directory, part);
      if (create) {
        try {
          await mkdir(directory, { mode: 0o700 });
        } catch (error) {
          if (error.code !== "EEXIST") throw error;
        }
      }
      // Do not follow symlinks between stores or out of the private directory.
      if (!(await lstat(directory)).isDirectory()) throw new Error("Invalid dish store directory");
    }
    return join(directory, `${match[1]}.json`);
  }

  async function get(key, type = "text") {
    try {
      const path = await recordPath(key, false);
      const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
      try {
        if (!(await file.stat()).isFile()) throw new Error("Invalid dish store file");
        const value = await file.readFile("utf8");
        return type === "json" ? JSON.parse(value) : value;
      } finally {
        await file.close();
      }
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw error;
    }
  }

  async function put(key, value) {
    const record = typeof value === "string" && JSON.parse(value);
    if (!record || typeof record !== "object" || Array.isArray(record)) {
      throw new TypeError("Invalid generated dish record");
    }
    const path = await recordPath(key, true);
    const temporary = `${path}.${randomUUID()}.tmp`;
    const file = await open(temporary, "wx", 0o600);
    try {
      try {
        await file.writeFile(value, "utf8");
        await file.sync();
      } finally {
        await file.close();
      }
      // Publish a complete file atomically. Concurrent writers cannot replace the first record.
      try {
        await link(temporary, path);
      } catch (error) {
        if (error.code !== "EEXIST" || await get(key) !== value) throw error;
      }
    } finally {
      await unlink(temporary);
    }
  }

  return { get, put };
}
