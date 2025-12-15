import { ProjectFiles } from "../types";

export interface AnalysisProblem {
  id: string;
  file: string;
  line: number;
  message: string;
  severity: 'warning' | 'error' | 'todo';
}

export const analyzeProject = (files: ProjectFiles): AnalysisProblem[] => {
  const problems: AnalysisProblem[] = [];
  let hasConstraintLayoutInXml = false;
  let hasConstraintLayoutInGradle = false;

  Object.entries(files).forEach(([path, content]) => {
    const lines = content.split('\n');

    // --- CHECK 1: Dependency Tracking ---
    if (path.endsWith('build.gradle.kts')) {
        if (content.includes('androidx.constraintlayout:constraintlayout')) {
            hasConstraintLayoutInGradle = true;
        }
    }

    if (path.endsWith('.xml')) {
        if (content.includes('androidx.constraintlayout.widget.ConstraintLayout')) {
            hasConstraintLayoutInXml = true;
        }
    }

    // --- CHECK 2: Bracket Balance (Syntax Error) ---
    if (path.endsWith('.kt') || path.endsWith('.java')) {
        let balance = 0;
        for (let i = 0; i < content.length; i++) {
            if (content[i] === '{') balance++;
            if (content[i] === '}') balance--;
        }
        if (balance !== 0) {
            problems.push({
                id: `${path}-syntax-bracket`,
                file: path,
                line: lines.length,
                message: balance > 0 ? "Missing closing brace '}'" : "Extra closing brace '}' detected",
                severity: 'error'
            });
        }
    }

    lines.forEach((lineContent, index) => {
      const lineNum = index + 1;
      const trimmed = lineContent.trim();

      // --- CHECK 3: TODOs ---
      if (trimmed.includes('TODO')) {
         problems.push({
            id: `${path}-${lineNum}-todo`,
            file: path,
            line: lineNum,
            message: trimmed.substring(trimmed.indexOf('TODO')),
            severity: 'todo'
         });
      }

      // --- CHECK 4: Hardcoded Strings ---
      if (path.endsWith('.xml') && !path.includes('strings.xml') && !path.includes('colors.xml')) {
        if (lineContent.includes('android:text="') && !lineContent.includes('@string/') && !lineContent.includes('@tools:')) {
          problems.push({
            id: `${path}-${lineNum}-hardcoded`,
            file: path,
            line: lineNum,
            message: 'Hardcoded string detected. Should use @string resource.',
            severity: 'warning'
          });
        }
      }

      // --- CHECK 5: findViewById usage ---
      if (path.endsWith('.kt')) {
        if (lineContent.includes('findViewById')) {
          problems.push({
            id: `${path}-${lineNum}-findviewbyid`,
            file: path,
            line: lineNum,
            message: 'Avoid findViewById. Use ViewBinding instead.',
            severity: 'warning'
          });
        }
      }
    });
  });

  // --- Final Logic Checks ---
  if (hasConstraintLayoutInXml && !hasConstraintLayoutInGradle) {
      problems.push({
          id: 'missing-dependency-constraintlayout',
          file: 'app/build.gradle.kts',
          line: 1,
          message: 'Build Error: Used ConstraintLayout in XML but missing dependency in build.gradle.kts',
          severity: 'error'
      });
  }

  return problems;
};