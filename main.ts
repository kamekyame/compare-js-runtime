import $ from "@david/dax";
import * as path from "@std/path";
import pretty from "prettysize";

class NodeConfig {
  constructor(public binPath: string) {}

  static async init() {
    await $`mise use node`;
    const binPath = path.join(await $`mise where node`.text(), "bin/node");
    return new this(binPath);
  }

  async version() {
    return await $`${this.binPath} -v`.text();
  }

  async binary() {
    return await $.path(this.binPath).stat();
  }

  async createSea() {
    const outputPath = "compile/node-hello";

    await $`${this.binPath} --experimental-sea-config compile/node-sea-config.json`;
    await $.path(this.binPath).copy(outputPath, { overwrite: true });
    await $`codesign --remove-signature ${outputPath}`;
    await $`npx --yes postject ${outputPath} NODE_SEA_BLOB compile/node-hello.blob \
    --sentinel-fuse NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2 \
    --macho-segment-name NODE_SEA`;
    await $`codesign --sign - ${outputPath}`;

    return $.path(outputPath).stat();
  }
}

class DenoConfig {
  constructor(public binPath: string) {}

  static async init() {
    await $`mise use deno`;
    const binPath = path.join(await $`mise where deno`.text(), "bin/deno");
    return new this(binPath);
  }

  async version() {
    return await $`${this.binPath} --version`.text();
  }

  async binary() {
    return await $.path(this.binPath).stat();
  }

  async createSea() {
    const outputPath = "compile/deno-hello";

    await $`${this.binPath} compile --output=${outputPath} compile/hello.js`;

    return $.path(outputPath).stat();
  }
}

class BunConfig {
  constructor(public binPath: string) {}

  static async init() {
    await $`mise use bun`;
    const binPath = path.join(await $`mise where bun`.text(), "bin/bun");
    return new this(binPath);
  }

  async version() {
    return await $`${this.binPath} --version`.text();
  }

  async binary() {
    return await $.path(this.binPath).stat();
  }

  async createSea() {
    const outputPath = "compile/bun-hello";

    await $`${this.binPath} build compile/hello.js --compile --outfile ${outputPath}`;

    return $.path(outputPath).stat();
  }
}

const [nodeConfig, denoConfig, bunConfig] = await Promise.all([
  NodeConfig.init(),
  DenoConfig.init(),
  BunConfig.init(),
]);

const [nodeVersion, denoVersion, bunVersion] = await Promise.all([
  nodeConfig.version(),
  denoConfig.version(),
  bunConfig.version(),
]);

const [nodeStat, denoStat, bunStat] = await Promise.all([
  nodeConfig.binary(),
  denoConfig.binary(),
  bunConfig.binary(),
]);

const [nodeSeaStat, denoSeaStat, bunSeaStat] = await Promise.all([
  nodeConfig.createSea(),
  denoConfig.createSea(),
  bunConfig.createSea(),
]);

const data = {
  version: {
    node: nodeVersion,
    deno: denoVersion,
    bun: bunVersion,
  },
  binary: {
    node: pretty(nodeStat?.size),
    deno: pretty(denoStat?.size),
    bun: pretty(bunStat?.size),
  },
  sea: {
    node: pretty(nodeSeaStat?.size),
    deno: pretty(denoSeaStat?.size),
    bun: pretty(bunSeaStat?.size),
  },
};

console.table(data);
