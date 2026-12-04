import { Plus } from "lucide-react";
import type { Item } from "../core/schema";
import { AppSelect } from "./AppSelect";
import { developerValue } from "../core/developer";
export function DeveloperFilters({
  onCreate,
  items,
  project,
  environment,
  onProject,
  onEnvironment,
}: {
  onCreate: () => void;
  items: Item[];
  project: string;
  environment: string;
  onProject: (value: string) => void;
  onEnvironment: (value: string) => void;
}) {
  return (
    <section className="developer-filters" aria-label="Developer Vault filters">
      <div className="developer-filter-heading">
        <h2>Developer Vault</h2>
        <button
          type="button"
          className="icon-button gold"
          aria-label="Add developer secret"
          onClick={onCreate}
        >
          <Plus size={19} />
        </button>
      </div>
      <p>Secrets organized by project and environment.</p>
      <div className="developer-metadata">
        <AppSelect
          aria-label="Filter by project"
          value={project}
          onValueChange={onProject}
        >
          <option value="">All projects</option>
          {[
            ...new Set(
              items
                .filter((item) => item.type === "developer")
                .map((item) => developerValue(item, "Project"))
                .filter(Boolean),
            ),
          ]
            .sort()
            .map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
        </AppSelect>
        <AppSelect
          aria-label="Filter by environment"
          value={environment}
          onValueChange={onEnvironment}
        >
          <option value="">All environments</option>
          {[
            ...new Set(
              items
                .filter((item) => item.type === "developer")
                .map((item) => developerValue(item, "Environment"))
                .filter(Boolean),
            ),
          ]
            .sort()
            .map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
        </AppSelect>
      </div>
    </section>
  );
}
