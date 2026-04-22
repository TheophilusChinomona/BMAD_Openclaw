import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { loadProjectConfig, resolveTemplateVariables } from "../lib/project-config.ts";

describe("project-config", () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "bmad-config-test-"));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it("returns defaults when bmad.config.yaml is missing", async () => {
    const cfg = await loadProjectConfig(tempDir, "Demo Project");

    expect(cfg.sourcePath).toBeNull();
    expect(cfg.variables.project_name).toBe("Demo Project");
    expect(cfg.variables.user_name).toBe("User");
    expect(cfg.variables.planning_artifacts).toBe(
      join(tempDir, "_bmad-output/planning-artifacts")
    );
    expect(cfg.agentOverrides).toEqual({});
  });

  it("loads core/company/agent overrides from bmad.config.yaml", async () => {
    const config = `
core:
  user_name: "Theo"
  communication_language: "english"
  output_folder: "artifacts"
company:
  name: "SpecCon"
  tech_stack: "TypeScript, Node"
  conventions: "Conventional commits"
agents:
  analyst:
    name: "Maya"
    emoji: "🧠"
    persona_append: "Always include confidence levels."
    openclaw_agent_id: "maya-analyst"
`;

    await writeFile(join(tempDir, "bmad.config.yaml"), config, "utf-8");

    const cfg = await loadProjectConfig(tempDir, "Demo Project");

    expect(cfg.sourcePath).toBe(join(tempDir, "bmad.config.yaml"));
    expect(cfg.variables.user_name).toBe("Theo");
    expect(cfg.variables.output_folder).toBe("artifacts");
    expect(cfg.variables.planning_artifacts).toBe(
      join(tempDir, "artifacts/planning-artifacts")
    );
    expect(cfg.company.name).toBe("SpecCon");
    expect(cfg.company.techStack).toBe("TypeScript, Node");

    expect(cfg.agentOverrides.analyst?.name).toBe("Maya");
    expect(cfg.agentOverrides.analyst?.emoji).toBe("🧠");
    expect(cfg.agentOverrides.analyst?.personaAppend).toContain("confidence levels");
    expect(cfg.agentOverrides.analyst?.runtimeAgentId).toBe("maya-analyst");
  });

  it("resolves template variables for both {var} and {{var}} patterns", () => {
    const resolved = resolveTemplateVariables(
      "Hello {user_name} / {{project_name}}",
      {
        "project-root": "/tmp/proj",
        project_name: "Demo",
        user_name: "Theo",
        communication_language: "english",
        document_output_language: "english",
        user_skill_level: "expert",
        output_folder: "_bmad-output",
        planning_artifacts: "/tmp/proj/_bmad-output/planning-artifacts",
        implementation_artifacts: "/tmp/proj/_bmad-output/implementation-artifacts",
        product_knowledge: "/tmp/proj/docs",
      }
    );

    expect(resolved).toBe("Hello Theo / Demo");
  });
});
