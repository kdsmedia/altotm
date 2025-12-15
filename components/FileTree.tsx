import React, { useState, useMemo } from 'react';
import { ChevronRight, ChevronDown, Folder, FolderOpen } from 'lucide-react';
import { FileIcon } from './FileIcon';

interface TreeNode {
  name: string;
  path: string;
  type: 'file' | 'folder';
  children: TreeNode[];
}

interface FileTreeProps {
  files: { [path: string]: string };
  selectedFile: string | null;
  onSelect: (path: string) => void;
}

const buildTree = (paths: string[]): TreeNode[] => {
  const root: TreeNode[] = [];
  
  paths.forEach(path => {
    const parts = path.split('/');
    let currentLevel = root;
    
    parts.forEach((part, index) => {
      const isFile = index === parts.length - 1;
      const existingPath = currentLevel.find(item => item.name === part);
      
      if (existingPath) {
        currentLevel = existingPath.children;
      } else {
        const newItem: TreeNode = {
          name: part,
          path: isFile ? path : parts.slice(0, index + 1).join('/'),
          type: isFile ? 'file' : 'folder',
          children: []
        };
        currentLevel.push(newItem);
        currentLevel = newItem.children;
      }
    });
  });

  const sortNodes = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => {
      if (a.type === b.type) return a.name.localeCompare(b.name);
      return a.type === 'folder' ? -1 : 1;
    });
    nodes.forEach(node => {
      if (node.children.length > 0) sortNodes(node.children);
    });
  };

  sortNodes(root);
  return root;
};

const FileTreeNode: React.FC<{ 
  node: TreeNode; 
  depth: number; 
  selectedFile: string | null;
  onSelect: (path: string) => void;
  initiallyExpanded?: boolean;
}> = ({ node, depth, selectedFile, onSelect, initiallyExpanded = false }) => {
  const [isExpanded, setIsExpanded] = useState(initiallyExpanded || node.path === 'app' || node.path === 'app/src' || node.path === 'app/src/main');
  
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (node.type === 'folder') {
      setIsExpanded(!isExpanded);
    } else {
      onSelect(node.path);
    }
  };

  const isSelected = node.path === selectedFile;

  return (
    <div>
      <div 
        onClick={handleClick}
        className={`flex items-center py-[3px] px-2 cursor-pointer select-none transition-colors text-[11px] whitespace-nowrap font-sans ${
          isSelected 
            ? 'bg-[#3574f0] text-white dark:bg-[#214283] dark:text-[#dfe1e5]' 
            : 'text-gray-600 dark:text-[#dfe1e5] hover:bg-gray-200 dark:hover:bg-[#2b2d30]'
        }`}
        style={{ paddingLeft: `${depth * 14 + 10}px` }}
      >
        <span className="mr-1 opacity-70 w-3 flex justify-center">
             {node.type === 'folder' && (isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />)}
        </span>
        
        {node.type === 'folder' ? (
           <Folder className={`w-3.5 h-3.5 mr-2 ${isSelected ? 'text-white' : 'text-gray-400 dark:text-[#8c8c8c]'}`} />
        ) : (
          <FileIcon filename={node.name} className={`w-3.5 h-3.5 mr-2 flex-shrink-0 ${isSelected ? 'text-white' : ''}`} />
        )}
        
        <span className="truncate">{node.name}</span>
      </div>
      
      {node.type === 'folder' && isExpanded && (
        <div>
          {node.children.map(child => (
            <FileTreeNode 
              key={child.path} 
              node={child} 
              depth={depth + 1} 
              selectedFile={selectedFile}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const FileTree: React.FC<FileTreeProps> = ({ files, selectedFile, onSelect }) => {
  const treeData = useMemo(() => buildTree(Object.keys(files)), [files]);

  return (
    <div className="py-2 select-none">
      {treeData.map(node => (
        <FileTreeNode 
          key={node.path} 
          node={node} 
          depth={0} 
          selectedFile={selectedFile} 
          onSelect={onSelect}
        />
      ))}
    </div>
  );
};