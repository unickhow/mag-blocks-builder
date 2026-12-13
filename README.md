# Mag Blocks Builder

English · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md)

Build magnetic tile scenes and measure what happens when you remove a support. The same headless Rapier engine powers the **mangotile-physics** [Agent Skill](https://agentskills.io/specification), JSON command line and JavaScript library. It runs without a browser or an AI account.

## Install with Claude Code

Use the [plugin marketplace](https://code.claude.com/docs/en/plugins/create-marketplace) for Claude Code. For a local checkout, replace `OWNER/mag-blocks-builder` with the absolute path to this repository. After publishing on GitHub, substitute the actual account or organization for `OWNER`. Run these commands inside Claude Code.

```text
/plugin marketplace add OWNER/mag-blocks-builder
/plugin install mag-blocks-builder@mag-blocks-builder
/reload-plugins
```

Try the plugin skill in the same session.

```text
/mag-blocks-builder:mangotile-physics Simulate the castle for two seconds. Report sleeping tiles and roof heights.
```

Recent Claude Code versions also support `/plugin install mag-blocks-builder --marketplace OWNER/mag-blocks-builder` as a shortcut for adding and installing. To update, run `/plugin marketplace update mag-blocks-builder`, then `/plugin update mag-blocks-builder@mag-blocks-builder` and reload plugins.

Use Node.js 22 and pnpm 10. On first use the skill may request permission to install the pinned dependencies. The plugin runs no install hooks. Its manifest uses the repository root so all clients load the same `skills/mangotile-physics` source. Choose either the plugin or the standalone Claude Code skill below to avoid duplicate discovery.

## Try it from the repository

Use Node.js 22 and pnpm 10. From the repository root run the following commands.

```sh
cd skills/mangotile-physics
pnpm install --frozen-lockfile --ignore-scripts
pnpm test
echo '{"example":"castle","seconds":2}' | node scripts/run.js
```

The sample contains 35 tiles. Check the final roof heights as well as the sleeping count. A collapsed castle can come to rest. See the [scene format and support removal example](skills/mangotile-physics/SKILL.md).

## Install as a standalone Agent Skill

Choose a project directory for each client. The ZIP contains one portable skill. Only Codex uses the optional UI settings in `agents/openai.yaml`.

| Client | Project directory | Try it |
|---|---|---|
| [Codex](https://developers.openai.com/codex/skills/) | `.agents/skills` | Mention `$mangotile-physics` |
| [Claude Code](https://code.claude.com/docs/en/skills) | `.claude/skills` | Enter `/mangotile-physics` followed by the task |
| [Gemini CLI](https://geminicli.com/docs/cli/tutorials/skills-getting-started/) | `.agents/skills` or `.gemini/skills` | In a trusted workspace use `/skills reload`, then `/skills list` and describe the task |

Download the [ZIP](mangotile-physics.zip) and [checksum](mangotile-physics.zip.sha256) into the same folder. Verify with `shasum -a 256 -c mangotile-physics.zip.sha256` there. For a new installation, run the following from the destination project. Set `dest=.claude/skills` for Claude Code. For a user-wide installation use `$HOME/.agents/skills`, `$HOME/.claude/skills` or `$HOME/.gemini/skills` as appropriate. Back up and move any existing copy first because `unzip -n` skips existing files.

```sh
dest=.agents/skills
mkdir -p "$dest"
unzip -n "$HOME/Downloads/mangotile-physics.zip" -d "$dest"
pnpm --dir "$dest/mangotile-physics" install --frozen-lockfile --ignore-scripts
pnpm --dir "$dest/mangotile-physics" test
```

Alternatively, install for all three clients with the [Skills CLI](https://github.com/vercel-labs/skills). Replace the example path with a local checkout or a published GitHub owner/repository. Codex and Gemini CLI share one copy.

```sh
npx skills@1.7.4 add /path/to/mag-blocks-builder --skill mangotile-physics -a codex claude-code gemini-cli --copy
for dir in .agents/skills .claude/skills; do
  pnpm --dir "$dir/mangotile-physics" install --frozen-lockfile --ignore-scripts
  pnpm --dir "$dir/mangotile-physics" test
done
```

Try the same request in any client.

> Stack six square tiles. Remove the bottom tile after two seconds. Compare the remaining heights by original tile index and report whether the stack settled.

For another Agent Skills client, copy the complete skill directory into its discovery path. For an assistant without skill discovery, provide [SKILL.md](skills/mangotile-physics/SKILL.md) as context. Have it generate a scene, run `node scripts/run.js < scene.json` in the skill directory and provide the JSON output for analysis. A text-only assistant can prepare input and interpret returned measurements.

## Package and integrate

From the repository root, run `python3 package-skill.py` to rebuild the ZIP and SHA-256 file. Before publishing, check licensing, bump the version in both `.claude-plugin/plugin.json` and `skills/mangotile-physics/package.json`, and run `claude plugin validate . --strict`. The dependency lockfile pins Three.js and Rapier. The ZIP excludes installed dependencies.

For a web application in a sibling checkout, run the following from the web project. Adjust the version when upgrading and commit the archive and lockfile together.

```sh
mkdir -p vendor
pnpm --dir ../mag-blocks-builder/skills/mangotile-physics pack --pack-destination "$PWD/vendor"
pnpm add ./vendor/mangotile-physics-0.1.0.tgz
```

The package exports `Simulation` and the assembly helpers in `mangotile-physics/castle`. Use an ESM environment with top-level await. One engine unit is 75 mm. The JSON interface uses millimeters.

```js
import { Simulation, dt } from 'mangotile-physics'
const sim = new Simulation()
const tile = sim.add('square', [0, 1, 0])
for (let i = 0; i < 1 / dt; i++) sim.step()
console.log(tile.translation().y * 75)
sim.world.free()
```

## Model and limits

The [Dreamer set](https://www.angelbaby.com.tw/zh-hant/products/1320110400035-37) informed the square and triangle selection. Rectangles are also available. Specialty pieces such as the [Magician set](https://www.bb888.com.tw/products/mntlmagician) tracks and vehicles are outside this model. [LDraw Nova](https://github.com/anteloc/ldraw-nova) inspired the assembly approach. The implementation uses its own code and scene format.

The baseline square measures 75 × 75 × 7.1 mm according to a [third-party comparison](https://planet573.com/blog/d/10). Other proportions, 30 g per square unit, friction 0.45, restitution 0.08 and two magnetic sites per unit edge are approximations. Nearly parallel sites attract within 15 mm. Paired forces and damping allow rotation and natural sleep. Use `sim.gravity` and `sim.strength` to wake bodies after parameter changes.

The solver runs at 720 Hz. Each face has a 0.075 mm [contact skin](https://rapier.rs/javascript3d/classes/ColliderDesc.html#setContactSkin). A locked support 0.1125 mm below the floor limits compression. Tests cover twelve-layer stacks, mixed shapes and 120 mm drops. Center spacing alone cannot rule out local penetration at arbitrary angles. Internal magnet rotation, repulsion and plastic deformation remain unmodeled. Validate loads against physical samples before relying on them.
