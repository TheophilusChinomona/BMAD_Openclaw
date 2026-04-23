# BMAD Multi-Runtime Orchestrator (OpenClaw, Codex, Claude, Hermes)

AI-driven agile development framework based on the [BMad Method](https://github.com/bmadcode/BMAD-METHOD), with this fork targeting multi-runtime support:

- OpenClaw
- Codex
- Claude
- Hermes

The current implementation is OpenClaw-first and acts as the baseline while adapters for the other runtimes are introduced.

## Runtime Status

| Runtime | Status | Notes |
|---------|--------|-------|
| OpenClaw | Implemented | Full toolset currently available |
| Codex | Planned | Adapter to be built from shared core |
| Claude | Planned | Adapter to be built from shared core |
| Hermes | Planned | Adapter to be built from shared core |

Roadmap and execution details: [plan.md](./plan.md)

## BMAD Method Source (Upstream Reuse)

Yes, this fork still uses the BMAD method assets from upstream BMAD Method.

- Agent persona definitions are loaded from bundled BMAD YAML files (`bmad-method/bmm/agents/*`, `bmad-method/core/agents/*`).
- Workflow definitions and step files are loaded from bundled BMAD workflow content (`bmad-method/**/workflows/**`).
- This plugin does orchestration/runtime integration; it does not replace BMAD methodology content.

In short: BMAD method content remains upstream-compatible, while this project provides runtime adapters and orchestration behavior.

## What Exists Today

Each workflow uses specialist personas (Analyst, PM, Architect, etc.) with isolated context per workflow. The master orchestration flow is:

- analysis -> planning -> solutioning -> implementation

Current toolset:

| Tool | Purpose |
|------|---------|
| `bmad_init_project` | Initialize `_bmad/` state and config |
| `bmad_list_workflows` | Show workflows available from current state |
| `bmad_start_workflow` | Start workflow and return execution prompt/context |
| `bmad_load_step` | Load next step in active workflow |
| `bmad_save_artifact` | Persist step output artifact |
| `bmad_complete_workflow` | Finalize active workflow |
| `bmad_get_state` | Inspect current state and progress |

## Optional Team Config (Issue #3)

You can add an optional `bmad.config.yaml` in your project root to override defaults without editing bundled BMAD files.

Supported override areas:

- `core`: user and output defaults (`user_name`, language, output paths)
- `company`: org context injected into workflow prompts (`name`, `tech_stack`, `conventions`)
- `agents`: per-agent persona overrides (`name`, `emoji`, `communication_style`, `persona_append`)
- runtime agent id hints (`openclaw_agent_id`, `codex_agent_id`, `claude_agent_id`, `hermes_agent_id`)

Use the template in [bmad.config.example.yaml](./bmad.config.example.yaml).

## OpenClaw Setup (Current Working Runtime)

### Install

```bash
# Clone this fork into OpenClaw extensions
git clone https://github.com/TheophilusChinomona/BMAD_Openclaw.git ~/.openclaw/extensions/bmad-method

# Install dependencies
cd ~/.openclaw/extensions/bmad-method && npm install
```

### Configure

Add to `~/.openclaw/openclaw.json`:

```json5
{
  plugins: {
    load: {
      paths: ["~/.openclaw/extensions/bmad-method"]
    },
    entries: {
      "bmad-method": {
        enabled: true,
        config: {}
      }
    }
  },
  agents: {
    list: [
      {
        id: "bmad-master",
        name: "BMad Master",
        tools: {
          allow: ["bmad-method"]
        }
      }
    ]
  },
  tools: {
    agentToAgent: {
      enabled: true,
      allow: ["main", "bmad-master"]
    }
  }
}
```

Create the master's workspace and restart:

```bash
mkdir -p ~/.openclaw/workspace-bmad
openclaw gateway restart
```

### Verify

```text
[plugins] BMad Method plugin loaded. Method path: ...
[plugins] BMad Method: registered 7 tools
```

Compatibility note (OpenClaw 2026\.3\.13+): tools now register in strict mode by default.
If your environment requires legacy optional registration, set plugin config `registerToolsAsOptional: true`.

Troubleshooting quick checks:

- Ensure `plugins.entries["bmad-method"].enabled` is `true`
- Ensure `plugins.allow` includes `"bmad-method"`
- Ensure `agents.list[].tools.allow` includes either `"bmad-method"` or explicit BMAD tool names
- If tools still do not appear, restart the OpenClaw gateway after config changes

## Usage

1. Start a chat with `bmad-master`.
2. Run `bmad_init_project` once for the target repo/project path.
3. Run `bmad_list_workflows` to choose what is unlocked.
4. Start with `bmad_start_workflow` in either:
- `normal` mode (checkpoint/feedback per step)
- `yolo` mode (autonomous run-through)
5. During execution, workflow agents cycle through `bmad_load_step` and `bmad_save_artifact` until finalization with `bmad_complete_workflow`.

## Workflow Shape

```text
User -> main -> sessions_send -> bmad-master
                                    |
                                    v
                          bmad_init_project
                                    |
                                    v
                         bmad_start_workflow -> task prompt
                                    |
                                    v
                         sessions_spawn(task) -> sub-agent
                                    |
                                    v
              bmad_load_step -> execute -> bmad_save_artifact (repeat)
                                    |
                                    v
                        bmad_complete_workflow
                                    |
                                    v
                          announce -> bmad-master
                                    |
                                    v
                          propose next workflow
```

## BMad Phases

| Phase | Primary Agents | Typical Workflows |
|-------|----------------|-------------------|
| Analysis | Analyst | Product brief, market/domain/technical research |
| Planning | PM, UX Designer | PRD creation/validation/editing, UX design |
| Solutioning | Architect, PM | Architecture, epics and stories, readiness checks |
| Implementation | SM, Dev, QA | Sprint planning/status, stories, dev, review, test generation |

## Project Structure

```text
project/
├── _bmad/
│   ├── state.json
│   ├── config.yaml
│   ├── core/ -> symlink
│   └── bmm/ -> symlink
├── _bmad-output/
│   ├── planning-artifacts/
│   └── implementation-artifacts/
└── docs/
```

## Development

```bash
npm install
npm test
npm run typecheck
```

## Architecture History

- V1: Multi-agent via `sessions_spawn` with larger prompt footprint.
- V2: Single-session persona role-playing.
- V3 (current baseline): Top-level master agent with workflow-scoped execution and explicit tool/state orchestration.
- V4 (planned in this fork): Runtime-agnostic core + adapters for OpenClaw, Codex, Claude, and Hermes.

## License

MIT
