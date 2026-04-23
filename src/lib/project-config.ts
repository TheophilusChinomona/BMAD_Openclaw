/**
 * Project config loader — optional bmad.config.yaml at project root.
 *
 * Purpose:
 * - Allow teams to customize user/context defaults without forking method files
 * - Override persona metadata per agent (name/title/style/etc.)
 * - Inject organization context into workflow prompts
 */

import { readFile } from "node:fs/promises";
import { join, isAbsolute } from "node:path";
import { parse as parseYaml } from "yaml";
import type {
  AgentPersonaOverride,
  BmadProjectConfig,
  BmadProjectVariables,
  CompanyContext,
} from "../types.ts";

const CONFIG_FILENAME = "bmad.config.yaml";

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as UnknownRecord;
  }
  return {};
}

function readString(obj: UnknownRecord, key: string): string | undefined {
  const v = obj[key];
  if (typeof v === "string" && v.trim().length > 0) {
    return v.trim();
  }
  return undefined;
}

function toAbsolute(projectPath: string, rawPath: string): string {
  return isAbsolute(rawPath) ? rawPath : join(projectPath, rawPath);
}

function createDefaultVariables(
  projectPath: string,
  projectName: string
): BmadProjectVariables {
  return {
    "project-root": projectPath,
    project_name: projectName,
    user_name: "User",
    communication_language: "english",
    document_output_language: "english",
    user_skill_level: "expert",
    output_folder: "_bmad-output",
    planning_artifacts: join(projectPath, "_bmad-output/planning-artifacts"),
    implementation_artifacts: join(projectPath, "_bmad-output/implementation-artifacts"),
    product_knowledge: join(projectPath, "docs"),
  };
}

function buildVariables(
  projectPath: string,
  projectName: string,
  raw: UnknownRecord
): BmadProjectVariables {
  const defaults = createDefaultVariables(projectPath, projectName);
  const core = asRecord(raw.core);

  const outputFolder = readString(core, "output_folder") ?? defaults.output_folder;

  const planningDefault = join(outputFolder, "planning-artifacts");
  const implementationDefault = join(outputFolder, "implementation-artifacts");

  return {
    "project-root": projectPath,
    project_name: projectName,
    user_name: readString(core, "user_name") ?? defaults.user_name,
    communication_language:
      readString(core, "communication_language") ?? defaults.communication_language,
    document_output_language:
      readString(core, "document_output_language") ?? defaults.document_output_language,
    user_skill_level: readString(core, "user_skill_level") ?? defaults.user_skill_level,
    output_folder: outputFolder,
    planning_artifacts: toAbsolute(
      projectPath,
      readString(core, "planning_artifacts") ?? planningDefault
    ),
    implementation_artifacts: toAbsolute(
      projectPath,
      readString(core, "implementation_artifacts") ?? implementationDefault
    ),
    product_knowledge: toAbsolute(
      projectPath,
      readString(core, "product_knowledge") ?? "docs"
    ),
  };
}

function buildCompany(raw: UnknownRecord): CompanyContext {
  const company = asRecord(raw.company);
  return {
    name: readString(company, "name"),
    techStack: readString(company, "tech_stack"),
    conventions: readString(company, "conventions"),
  };
}

function buildAgentOverrides(raw: UnknownRecord): Record<string, AgentPersonaOverride> {
  const agents = asRecord(raw.agents);
  const result: Record<string, AgentPersonaOverride> = {};

  for (const [agentId, value] of Object.entries(agents)) {
    const item = asRecord(value);

    const runtimeAgentId =
      readString(item, "runtime_agent_id") ??
      readString(item, "openclaw_agent_id") ??
      readString(item, "codex_agent_id") ??
      readString(item, "claude_agent_id") ??
      readString(item, "hermes_agent_id");

    const override: AgentPersonaOverride = {
      name: readString(item, "name"),
      title: readString(item, "title"),
      role: readString(item, "role"),
      identity: readString(item, "identity"),
      communicationStyle: readString(item, "communication_style"),
      principles: readString(item, "principles"),
      personaAppend: readString(item, "persona_append"),
      emoji: readString(item, "emoji"),
      runtimeAgentId,
    };

    const hasAnyValue = Object.values(override).some(
      (v) => typeof v === "string" && v.trim().length > 0
    );

    if (hasAnyValue) {
      result[agentId] = override;
    }
  }

  return result;
}

/**
 * Load project configuration from {projectPath}/bmad.config.yaml.
 * Missing file is valid and falls back to defaults.
 */
export async function loadProjectConfig(
  projectPath: string,
  projectName: string
): Promise<BmadProjectConfig> {
  const configPath = join(projectPath, CONFIG_FILENAME);

  try {
    const rawText = await readFile(configPath, "utf-8");
    const parsed = parseYaml(rawText);
    const root = asRecord(parsed);

    return {
      sourcePath: configPath,
      variables: buildVariables(projectPath, projectName, root),
      company: buildCompany(root),
      agentOverrides: buildAgentOverrides(root),
    };
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === "ENOENT") {
      return {
        sourcePath: null,
        variables: createDefaultVariables(projectPath, projectName),
        company: {},
        agentOverrides: {},
      };
    }
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to parse ${CONFIG_FILENAME}: ${msg}`);
  }
}

export function resolveTemplateVariables(
  template: string,
  vars: BmadProjectVariables
): string {
  let resolved = template;
  for (const [key, value] of Object.entries(vars)) {
    resolved = resolved.replaceAll(`{{${key}}}`, value);
    resolved = resolved.replaceAll(`{${key}}`, value);
  }
  return resolved;
}
