# BMAD Multi-Runtime Expansion Plan

## Objective

Evolve this fork from an OpenClaw-only plugin into a multi-runtime BMAD orchestration platform that supports:

- OpenClaw
- Codex
- Claude
- Hermes

The existing OpenClaw implementation remains the reference implementation and production baseline.

## Current Baseline

- Runtime support: OpenClaw only (implemented).
- Core capabilities implemented:
  - Workflow orchestration
  - Step loading
  - Artifact persistence
  - State tracking
  - Specialist persona loading
- Constraint: runtime assumptions are currently embedded in the plugin shape and tool flow.

## Target Architecture

Split the project into:

1. `core` orchestration engine (runtime-agnostic)
- Workflow registry
- Step loader and variable resolution
- State and artifact management
- Agent/persona prompt assembly

2. runtime adapters (runtime-specific)
- OpenClaw adapter
- Codex adapter
- Claude adapter
- Hermes adapter

3. runtime contract layer
- Unified command interface for:
  - start workflow
  - load next step
  - save artifact
  - complete workflow
  - inspect state
- Adapter translates contract into platform-native calls/events.

## Execution Strategy

### Phase 1: Core Extraction

- Move reusable logic from `src/lib` and `src/tools` into a runtime-agnostic core package.
- Define adapter interfaces:
  - `RuntimeAdapter`
  - `SessionAdapter`
  - `MessageBridge`
  - `ToolBridge`
- Keep OpenClaw behavior unchanged via an OpenClaw adapter wrapper.

Deliverable:
- Core package + OpenClaw adapter passing existing tests.

### Phase 2: Capability Matrix + Parity Gates

- Create a runtime capability matrix:
  - sub-agent spawning
  - tool invocation model
  - state persistence model
  - streaming vs blocking execution
  - sandbox/workspace semantics
- Define "minimum viable parity" for each runtime.

Deliverable:
- `docs/runtime-capability-matrix.md`
- Automated parity checklist in CI.

### Phase 3: Codex Adapter

- Implement Codex-specific adapter:
  - tool entrypoints
  - execution/state handoff
  - workspace path semantics
- Add integration tests for workflow start/load/save/complete loop.

Deliverable:
- Codex adapter in active use with baseline workflows.

### Phase 4: Claude Adapter

- Implement Claude adapter with the same contract.
- Ensure checkpoint behavior maps cleanly in normal mode and yolo mode.

Deliverable:
- Claude adapter with parity for core workflows.

### Phase 5: Hermes Adapter

- Implement Hermes adapter and runtime mapping.
- Resolve any transport or session-model gaps with adapter-level shims.

Deliverable:
- Hermes adapter with parity for core workflows.

### Phase 6: Unified Packaging + DX

- Publish runtime-specific entrypoints from one monorepo.
- Add install docs and quickstart scripts for each runtime.
- Add CI matrix (OpenClaw/Codex/Claude/Hermes) for smoke coverage.

Deliverable:
- Multi-runtime release candidate.

## Proposed Repo Layout

```text
/
├── packages/
│   ├── core/                  # Runtime-agnostic BMAD engine
│   ├── adapter-openclaw/
│   ├── adapter-codex/
│   ├── adapter-claude/
│   └── adapter-hermes/
├── bmad-method/               # Bundled BMAD method files
├── docs/
│   ├── runtime-capability-matrix.md
│   └── migration-notes.md
├── plan.md
└── README.md
```

## Definition of Done (Per Runtime)

A runtime is considered supported when all are true:

- Can initialize project state and directory structure.
- Can start a workflow and inject persona + step context.
- Can execute step progression (`load -> save -> load` loop).
- Can complete workflow and update project phase/progress.
- Supports both:
  - `normal` mode (interactive checkpointing)
  - `yolo` mode (autonomous progression)
- Passes runtime adapter integration tests.

## Risks and Mitigations

- Runtime behavior mismatch:
  - Mitigation: strict adapter boundary + capability flags.
- Prompt/agent semantics drift:
  - Mitigation: shared contract tests + golden workflow traces.
- State divergence across runtimes:
  - Mitigation: single canonical state schema in core.

## Immediate Next Steps

1. Create adapter interfaces and extract current OpenClaw logic behind them.
2. Introduce `packages/core` and move shared logic there.
3. Implement OpenClaw adapter shim to preserve current behavior.
4. Start Codex adapter as first non-OpenClaw target.
