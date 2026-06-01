import React, { useRef, useState, useEffect } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';

interface Interactive3DCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  strength?: number; // strength of 3D tilt rotation
}

export default function Interactive3DCard({ 
  children, 
  className = '', 
  onClick, 
  strength = 12 
}: Interactive3DCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  
  // Motion values to keep track of mouse coordinate percentages
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);

  // Smooth out the movement with physics spring forces
  const xSpring = useSpring(x, { stiffness: 120, damping: 15 });
  const ySpring = useSpring(y, { stiffness: 120, damping: 15 });

  // Map coordinate percentages [-0.5, 0.5] to rotation degrees
  const rotateX = useTransform(ySpring, [0, 1], [strength, -strength]);
  const rotateY = useTransform(xSpring, [0, 1], [-strength, strength]);

  // Handle pointer hover location calculations
  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    
    // Relative coordinates [0, 1] relative to the element box boundaries
    const relativeX = (event.clientX - rect.left) / rect.width;
    const relativeY = (event.clientY - rect.top) / rect.height;

    x.set(relativeX);
    y.set(relativeY);
  };

  // Reset rotation back to center on pointer leave
  const handleMouseLeave = () => {
    x.set(0.5);
    y.set(0.5);
  };

  const [isTouchDevice, setIsTouchDevice] = useState(false);
  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }, []);

  if (isTouchDevice) {
    return (
      <div 
        className={`p-1.5 ${className.includes('w-auto') ? 'inline-block' : 'block w-full'}`}
      >
        <div 
          onClick={(e) => {
            e.stopPropagation();
            if (onClick) onClick();
          }}
          className={`cursor-pointer active:scale-95 transition-transform duration-150 ${className}`}
        >
          {children}
        </div>
      </div>
    );
  }

  return (
    <div 
      style={{ perspective: '1200px' }} 
      className={`select-none p-1.5 ${className.includes('w-auto') ? 'inline-block' : 'block w-full'}`}
    >
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={onClick}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className={`cursor-pointer transition-shadow ${className}`}
      >
        {/* Child elements rendered with preserve-3d context. */}
        <div style={{ transform: 'translateZ(15px)', transformStyle: 'preserve-3d' }}>
          {children}
        </div>
      </motion.div>
    </div>
  );
}
