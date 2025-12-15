import JSZip from 'jszip';
import FileSaver from 'file-saver';
import { ProjectFiles } from '../types';

export const downloadProjectAsZip = async (files: ProjectFiles, appName: string) => {
  const zip = new JSZip();

  // Sort keys to look nice, though not strictly necessary for the zip structure
  const sortedPaths = Object.keys(files).sort();

  sortedPaths.forEach((path) => {
    zip.file(path, files[path]);
  });

  const blob = await zip.generateAsync({ type: 'blob' });
  // Clean filename
  const filename = `${appName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_android_project.zip`;
  
  // Handle inconsistent ESM exports for file-saver (sometimes it's default function, sometimes named)
  const saveAs = (FileSaver as any).saveAs || FileSaver;
  saveAs(blob, filename);
};