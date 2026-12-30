import { RUST_PROJECT_GUIDELINES } from './projectGuidelinesRust';
import { ROS2_PROJECT_GUIDELINES } from './projectGuidelinesRos2';
import { INTEGRATED_PROJECT_GUIDELINES } from './projectGuidelinesIntegrated';

export interface ProjectGuideline {
  objective: string;
  setupCommands: string[];
  architectureTree: string;
  implementationSteps: {
    phase: string;
    detail: string;
  }[];
  verificationCommands: string[];
  acceptanceCriteria: string[];
  pitfalls: string[];
}

export const PROJECT_GUIDELINES: Record<string, ProjectGuideline> = {
  ...RUST_PROJECT_GUIDELINES,
  ...ROS2_PROJECT_GUIDELINES,
  ...INTEGRATED_PROJECT_GUIDELINES,
};

export function getProjectGuideline(projectId: string): ProjectGuideline | undefined {
  return PROJECT_GUIDELINES[projectId];
}
