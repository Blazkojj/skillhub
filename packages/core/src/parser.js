/**
 * Simple zero-dependency Frontmatter & Markdown Parser for SkillHub Spec
 */

/**
 * Parses raw YAML/Frontmatter key-values into JavaScript Object
 * @param {string} yamlString 
 * @returns {Record<string, any>}
 */
function parseFrontmatterYaml(yamlString) {
  const result = {};
  const lines = yamlString.split(/\r?\n/);
  let currentKey = null;
  let inList = false;

  for (let line of lines) {
    line = line.trimEnd();
    if (!line || line.startsWith('#')) continue;

    // List items (e.g. "  - opencode")
    const listItemMatch = line.match(/^\s*-\s+(.+)$/);
    if (listItemMatch && currentKey) {
      if (!Array.isArray(result[currentKey])) {
        result[currentKey] = [];
      }
      let val = listItemMatch[1].trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      result[currentKey].push(val);
      continue;
    }

    // Key-Value pairs (e.g. "name: app-security-audit")
    const kvMatch = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (kvMatch) {
      const [, key, rawVal] = kvMatch;
      currentKey = key.trim();
      let val = rawVal.trim();

      if (!val) {
        // Might be starting a list or object
        continue;
      }

      // Inline array e.g. ["opencode", "claude-code"]
      if (val.startsWith('[') && val.endsWith(']')) {
        try {
          const items = val.slice(1, -1).split(',').map(s => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
          result[currentKey] = items;
        } catch {
          result[currentKey] = val;
        }
      } else {
        // Strip quotes
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        result[currentKey] = val;
      }
    }
  }

  return result;
}

/**
 * Parses a raw Skill document (YAML or SKILL.md format)
 * @param {string} content 
 * @returns {import('./types.js').UniversalSkillSpec}
 */
export function parseSkillSpec(content) {
  const frontmatterRegex = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;
  const match = content.match(frontmatterRegex);

  let metadata = {};
  let instructions = '';

  if (match) {
    metadata = parseFrontmatterYaml(match[1]);
    instructions = match[2].trim();
  } else {
    // Treat whole file as markdown instructions with inferred name
    instructions = content.trim();
    metadata = {
      name: 'unnamed-skill',
      version: '1.0.0',
      description: 'Skill without frontmatter metadata'
    };
  }

  return {
    name: metadata.name || 'unnamed-skill',
    version: metadata.version || '1.0.0',
    description: metadata.description || '',
    category: metadata.category || 'General',
    author: metadata.author || 'anonymous',
    license: metadata.license || 'MIT',
    tags: Array.isArray(metadata.tags) ? metadata.tags : (metadata.tags ? [metadata.tags] : []),
    targets: Array.isArray(metadata.targets) ? metadata.targets : (metadata.targets ? [metadata.targets] : ['universal']),
    dependencies: metadata.dependencies || {},
    permissions: metadata.permissions || {},
    instructions: instructions
  };
}

/**
 * Serializes a UniversalSkillSpec object back into SKILL.md format
 * @param {import('./types.js').UniversalSkillSpec} spec 
 * @returns {string}
 */
export function stringifySkillSpec(spec) {
  const frontmatterLines = ['---'];
  frontmatterLines.push(`name: ${spec.name}`);
  frontmatterLines.push(`version: ${spec.version}`);
  frontmatterLines.push(`description: "${spec.description || ''}"`);
  if (spec.author) frontmatterLines.push(`author: ${spec.author}`);
  if (spec.license) frontmatterLines.push(`license: ${spec.license}`);
  if (spec.tags && spec.tags.length > 0) {
    frontmatterLines.push(`tags: [${spec.tags.map(t => `"${t}"`).join(', ')}]`);
  }
  if (spec.targets && spec.targets.length > 0) {
    frontmatterLines.push(`targets: [${spec.targets.map(t => `"${t}"`).join(', ')}]`);
  }
  frontmatterLines.push('---');
  frontmatterLines.push('');
  frontmatterLines.push(spec.instructions || '');

  return frontmatterLines.join('\n');
}
