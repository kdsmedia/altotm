// Utility for basic code formatting

export const formatCode = (content: string, filename: string): string => {
  if (filename.endsWith('.json')) {
    try {
      return JSON.stringify(JSON.parse(content), null, 2);
    } catch (e) {
      return content;
    }
  }

  if (filename.endsWith('.xml')) {
    return formatXml(content);
  }

  if (filename.endsWith('.kt') || filename.endsWith('.java') || filename.endsWith('.gradle.kts')) {
    return formatKotlin(content);
  }

  return content;
};

const formatXml = (xml: string): string => {
  let formatted = '';
  let indent = '';
  const tab = '    ';
  
  // Remove existing whitespace between tags to normalize
  const normalized = xml.replace(/>\s*</g, '><').trim();
  
  // Split by tags
  const parts = normalized.split(/(?=<)|(?<=>)/g);
  
  parts.forEach(part => {
      if (!part.trim()) return;
      
      const isClosing = part.startsWith('</');
      const isSelfClosing = part.endsWith('/>') || (part.startsWith('<?') && part.endsWith('?>'));
      const isOpening = part.startsWith('<') && !isClosing && !isSelfClosing; // Opening tag, not self-closing
      
      if (isClosing) {
          indent = indent.substring(tab.length);
      }
      
      formatted += indent + part + '\n';
      
      if (isOpening) {
          indent += tab;
      }
  });

  return formatted.trim();
};

const formatKotlin = (code: string): string => {
  // Very basic beautifier for Kotlin/Java style languages
  // Real implementation would require an AST parser
  let indentLevel = 0;
  const tab = '    ';
  
  return code
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .map(line => {
      if (line.startsWith('}') || line.startsWith(']')) {
        indentLevel = Math.max(0, indentLevel - 1);
      }
      
      const indentedLine = tab.repeat(indentLevel) + line;
      
      if (line.endsWith('{') || line.endsWith('[') || line.endsWith('(')) {
        indentLevel++;
      }
      
      return indentedLine;
    })
    .join('\n');
};
