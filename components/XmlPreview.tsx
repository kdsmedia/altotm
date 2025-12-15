import React, { useMemo } from 'react';

interface XmlPreviewProps {
  xmlContent: string;
  width?: number; // Optional custom width
  height?: number; // Optional custom height
  onInteract?: (action: string, id?: string) => void;
}

// Helper to convert Android attributes to CSS
const getStyle = (attributes: NamedNodeMap, tagName: string): React.CSSProperties => {
  const style: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column', // Default to column to prevent stacking
    boxSizing: 'border-box',
    position: 'relative',
    overflow: 'hidden',
    flexShrink: 0, // Prevent shrinking
  };

  const getAttr = (name: string) => attributes.getNamedItem(`android:${name}`)?.value;
  const getAppAttr = (name: string) => attributes.getNamedItem(`app:${name}`)?.value;

  // --- DIMENSIONS ---
  const width = getAttr('layout_width');
  if (width === 'match_parent') style.width = '100%';
  else if (width === 'wrap_content') style.width = 'fit-content';
  else if (width && width !== '0dp') style.width = width.replace('dp', 'px');
  else if (width === '0dp') style.flex = 1;

  const height = getAttr('layout_height');
  if (height === 'match_parent') style.height = '100%';
  else if (height === 'wrap_content') style.height = 'fit-content';
  else if (height && height !== '0dp') style.height = height.replace('dp', 'px');
  else if (height === '0dp') style.flex = 1;

  const weight = getAttr('layout_weight');
  if (weight) style.flex = parseFloat(weight);

  // --- BACKGROUND & COLOR ---
  const bg = getAttr('background');
  if (bg) {
      if (bg.startsWith('#')) style.backgroundColor = bg;
      else if (bg === '?attr/colorPrimary') style.backgroundColor = '#6200EE';
      else if (bg === '?attr/colorSecondary') style.backgroundColor = '#03DAC6';
      else if (bg === '@android:color/white') style.backgroundColor = '#FFFFFF';
      else if (bg === '@android:color/black') style.backgroundColor = '#000000';
      else if (bg.includes('transparent')) style.backgroundColor = 'transparent';
      else style.backgroundColor = '#f0f0f0'; // Fallback grey for drawables
  }

  const tint = getAppAttr('backgroundTint');
  if (tint) style.backgroundColor = tint === '?attr/colorPrimary' ? '#6200EE' : tint;

  // --- SPACING (Padding/Margin) ---
  const padding = getAttr('padding');
  if (padding) style.padding = padding.replace('dp', 'px');
  
  const pAll = ['Left', 'Right', 'Top', 'Bottom', 'Start', 'End'];
  pAll.forEach(side => {
      const val = getAttr(`padding${side}`);
      if (val) {
          const cssSide = side === 'Start' ? 'Left' : side === 'End' ? 'Right' : side;
          // @ts-ignore
          style[`padding${cssSide}`] = val.replace('dp', 'px');
      }
  });

  const margin = getAttr('layout_margin');
  if (margin) style.margin = margin.replace('dp', 'px');
  
  pAll.forEach(side => {
      const val = getAttr(`layout_margin${side}`);
      if (val) {
          const cssSide = side === 'Start' ? 'Left' : side === 'End' ? 'Right' : side;
          // @ts-ignore
          style[`margin${cssSide}`] = val.replace('dp', 'px');
      }
  });

  // --- ALIGNMENT (Gravity) ---
  const gravity = getAttr('gravity');
  if (gravity) {
      if (gravity.includes('center')) {
          style.alignItems = 'center';
          style.justifyContent = 'center';
          style.textAlign = 'center';
      }
      if (gravity.includes('center_horizontal')) style.alignItems = 'center';
      if (gravity.includes('center_vertical')) style.justifyContent = 'center';
      if (gravity.includes('end') || gravity.includes('right')) {
          style.alignItems = 'flex-end';
          style.textAlign = 'right';
      }
  }

  // --- LAYOUT SPECIFICS ---
  
  // LinearLayout Orientation
  if (tagName.includes('LinearLayout')) {
    const orientation = getAttr('orientation');
    style.flexDirection = orientation === 'horizontal' ? 'row' : 'column';
  }
  
  // ConstraintLayout (Simulated as Relative/Flex Column to prevent overlap)
  if (tagName.includes('ConstraintLayout')) {
      style.display = 'flex';
      style.flexDirection = 'column'; // Force stack for simple preview
      style.justifyContent = 'flex-start';
  }

  // CardView
  if (tagName.includes('CardView') || tagName.includes('MaterialCardView')) {
      const radius = getAppAttr('cardCornerRadius') || getAttr('radius');
      if (radius) style.borderRadius = radius.replace('dp', 'px');
      style.boxShadow = '0 2px 4px rgba(0,0,0,0.2)';
      style.overflow = 'hidden';
      if (!style.backgroundColor) style.backgroundColor = '#fff';
  }

  // Text Styling
  const textSize = getAttr('textSize');
  if (textSize) style.fontSize = textSize.replace('sp', 'px');
  
  const textColor = getAttr('textColor');
  if (textColor) {
      if (textColor.startsWith('#')) style.color = textColor;
      else if (textColor === '@android:color/white') style.color = '#FFFFFF';
      else if (textColor === '@android:color/black') style.color = '#000000';
      else style.color = '#000000';
  }

  return style;
};

const AndroidView: React.FC<{ node: Element; onInteract?: (msg: string, id?: string) => void }> = ({ node, onInteract }) => {
  const tagName = node.tagName;
  const simpleTagName = tagName.split('.').pop() || tagName;
  const style = getStyle(node.attributes, tagName);
  
  const text = node.attributes.getNamedItem('android:text')?.value?.replace('@string/', '');
  const hint = node.attributes.getNamedItem('android:hint')?.value;
  const src = node.attributes.getNamedItem('android:src')?.value;
  const id = node.attributes.getNamedItem('android:id')?.value?.replace('@+id/', '');

  const children = Array.from(node.children).map((child, i) => (
    <AndroidView key={i} node={child} onInteract={onInteract} />
  ));

  const handleClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      onInteract?.('CLICK', id || simpleTagName);
  }

  // --- SPECIFIC RENDERERS ---

  if (simpleTagName.includes('TextView')) {
    return (
        <div style={{...style, display: 'flex', alignItems: 'center', minHeight: '1.2em'}}>
            {text || 'TextView'}
        </div>
    );
  }
  
  if (simpleTagName.includes('Button')) {
    return (
        <button 
            onClick={handleClick}
            style={{
                ...style, 
                backgroundColor: style.backgroundColor || '#6200EE', 
                color: style.color || 'white', 
                border: 'none', 
                borderRadius: '4px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: style.height === 'fit-content' ? '36px' : style.height,
                boxShadow: '0 2px 2px 0 rgba(0,0,0,0.14)',
                textTransform: 'uppercase',
                fontWeight: 600,
                padding: style.padding || '0 16px',
                cursor: 'pointer'
            }}>
            {text || 'BUTTON'}
        </button>
    );
  }

  if (simpleTagName.includes('EditText') || simpleTagName.includes('TextInput')) {
      return (
          <div style={{...style, minHeight: '40px', display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
            <input 
                type="text" 
                placeholder={hint || text || 'Enter text'}
                className="w-full bg-transparent border-b-2 border-gray-300 focus:border-[#6200EE] outline-none px-1 py-2"
                onClick={(e) => { e.stopPropagation(); onInteract?.('FOCUS', id); }}
            />
          </div>
      )
  }

  if (simpleTagName.includes('ImageView')) {
      return (
          <div style={{
              ...style, 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              backgroundColor: style.backgroundColor || '#e0e0e0',
              minHeight: style.height === 'fit-content' ? '100px' : style.height
            }}>
             {src ? (
                 <div className="text-center p-2">
                    <div className="text-[10px] text-gray-500 font-mono mb-1">IMAGE</div>
                    <div className="text-[9px] text-gray-400">{src}</div>
                 </div>
             ) : (
                 <div className="w-full h-full flex items-center justify-center text-gray-400">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                        <circle cx="8.5" cy="8.5" r="1.5"></circle>
                        <polyline points="21 15 16 10 5 21"></polyline>
                    </svg>
                 </div>
             )}
          </div>
      );
  }

  if (simpleTagName.includes('FloatingActionButton')) {
      return (
          <div 
             onClick={handleClick}
             className="absolute bottom-4 right-4 shadow-lg hover:shadow-xl active:scale-95 transition-all cursor-pointer flex items-center justify-center text-black"
             style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: '#03DAC6',
                zIndex: 10
             }}
            >
              <span className="text-2xl">+</span>
          </div>
      )
  }

  // ScrollView
  if (simpleTagName.includes('ScrollView')) {
      return (
          <div style={{...style, overflowY: 'auto', display: 'block'}}>
              {children}
          </div>
      )
  }

  // Default Container (Layouts)
  return (
    <div style={style} className="relative group">
        {/* Debug Label on Hover */}
        {children.length > 0 ? children : (
             <div className="p-4 border border-dashed border-gray-300 flex items-center justify-center text-gray-400 text-xs">
                {simpleTagName}
             </div>
        )}
    </div>
  );
};

export const XmlPreview: React.FC<XmlPreviewProps> = ({ xmlContent, width, height, onInteract }) => {
  const rootNode = useMemo(() => {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(xmlContent, "text/xml");
      const errorNode = doc.querySelector('parsererror');
      if (errorNode) return null;
      return doc.documentElement;
    } catch (e) {
      return null;
    }
  }, [xmlContent]);

  // Default Device Size (Pixel 5ish) if not provided
  const frameWidth = width || 360;
  const frameHeight = height || 720;

  if (!rootNode) {
    return (
        <div className="flex flex-col items-center justify-center h-full text-gray-400 bg-gray-50 dark:bg-[#1e1f22] p-4 text-center">
            <p className="text-sm font-semibold">Preview Unavailable</p>
            <p className="text-xs mt-1 opacity-70">The XML could not be parsed. Check for syntax errors.</p>
        </div>
    );
  }

  return (
    <div className="w-full h-full bg-[#eef0f2] dark:bg-[#0f1114] p-8 overflow-auto flex justify-center items-start">
        {/* Device Frame */}
        <div 
            style={{ width: `${frameWidth}px`, height: `${frameHeight}px` }} 
            className="bg-white dark:bg-[#121212] border-[14px] border-gray-800 rounded-[36px] shadow-2xl flex flex-col overflow-hidden relative shrink-0 transition-all duration-300 box-content"
        >
            {/* Notch / Status Bar */}
            <div className="h-7 bg-black text-white flex items-center justify-between px-6 select-none shrink-0 z-20">
                 <span className="text-[10px] font-medium">9:41</span>
                 <div className="flex gap-1.5">
                     <div className="w-2.5 h-2.5 bg-white/20 rounded-full"></div>
                     <div className="w-2.5 h-2.5 bg-white/20 rounded-full"></div>
                 </div>
            </div>
            
            {/* App Bar (Simulated if generic) */}
            {/* <div className="h-12 bg-[#6200EE] flex items-center px-4 shadow-sm shrink-0 z-10">
                <span className="text-white font-medium text-sm">App Preview</span>
            </div> */}

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden relative bg-white dark:bg-[#121212] text-gray-900 dark:text-white">
                 <AndroidView node={rootNode} onInteract={onInteract} />
            </div>
            
            {/* Navigation Bar */}
            <div className="h-10 bg-black flex items-center justify-center shrink-0">
                 <div className="w-16 h-1 bg-white/30 rounded-full"></div>
            </div>
        </div>
    </div>
  );
};