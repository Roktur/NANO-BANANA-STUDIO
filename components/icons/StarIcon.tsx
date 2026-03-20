import React from 'react';

export const StarIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg 
        xmlns="http://www.w3.org/2000/svg" 
        viewBox="0 0 20 20" 
        fill="currentColor" 
        {...props}
    >
        <path 
            fillRule="evenodd" 
            d="M10.868 2.884c.321-.662 1.215-.662 1.536 0l1.68 3.435c.16.326.478.545.84.585l3.79.55c.725.105 1.015.992.49 1.49l-2.74 2.67c-.26.254-.38.618-.32.975l.646 3.773c.124.722-.63 1.27-1.29.926l-3.39-1.782c-.3-.158-.65-.158-.95 0l-3.39 1.782c-.66.344-1.414-.204-1.29-.926l.646-3.773c.06-.357-.06-.721-.32-.975L1.51 9.934c-.524-.498-.234-1.385.49-1.49l3.79-.55c.362-.04.68-.26.84-.585l1.68-3.435z" 
            clipRule="evenodd" 
        />
    </svg>
);