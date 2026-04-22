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

## License

MIT
