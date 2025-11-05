'use client';

import { useEffect, useRef, useState } from 'react';

interface Box {
  id: number;
  color: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isGrabbed: boolean;
  targetZone?: string;
}

interface ArmSegment {
  x: number;
  y: number;
  length: number;
  angle: number;
}

export default function RoboticArmSimulation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [arm, setArm] = useState<ArmSegment[]>([
    { x: 400, y: 100, length: 120, angle: 0 },
    { x: 0, y: 0, length: 100, angle: 0 },
    { x: 0, y: 0, length: 80, angle: 0 }
  ]);
  const [isAnimating, setIsAnimating] = useState(false);
  const [currentBoxIndex, setCurrentBoxIndex] = useState(0);
  const [animationPhase, setAnimationPhase] = useState<'idle' | 'moving' | 'grabbing' | 'placing'>('idle');
  const [sortedCount, setSortedCount] = useState({ red: 0, blue: 0, green: 0, yellow: 0 });

  const colors = ['#FF4444', '#4444FF', '#44FF44', '#FFFF44'];
  const colorNames = ['red', 'blue', 'green', 'yellow'];

  useEffect(() => {
    const initialBoxes: Box[] = [];
    for (let i = 0; i < 12; i++) {
      const color = colors[Math.floor(Math.random() * colors.length)];
      initialBoxes.push({
        id: i,
        color,
        x: 50 + (i % 6) * 60,
        y: 450 + Math.floor(i / 6) * 60,
        width: 40,
        height: 40,
        isGrabbed: false
      });
    }
    setBoxes(initialBoxes);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw background
      ctx.fillStyle = '#1a1a2e';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw sorting zones
      const zones = [
        { color: '#FF4444', label: 'RED', x: 500, name: 'red' },
        { color: '#4444FF', label: 'BLUE', x: 600, name: 'blue' },
        { color: '#44FF44', label: 'GREEN', x: 700, name: 'green' },
        { color: '#FFFF44', label: 'YELLOW', x: 800, name: 'yellow' }
      ];

      zones.forEach(zone => {
        ctx.fillStyle = zone.color + '33';
        ctx.fillRect(zone.x, 400, 80, 150);
        ctx.strokeStyle = zone.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(zone.x, 400, 80, 150);

        ctx.fillStyle = '#ffffff';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(zone.label, zone.x + 40, 420);

        const count = sortedCount[zone.name as keyof typeof sortedCount];
        ctx.fillText(`${count}`, zone.x + 40, 520);
      });

      // Draw base
      ctx.fillStyle = '#555';
      ctx.fillRect(arm[0].x - 30, arm[0].y - 20, 60, 30);
      ctx.fillStyle = '#333';
      ctx.fillRect(arm[0].x - 35, arm[0].y - 25, 70, 10);

      // Calculate arm positions
      let currentX = arm[0].x;
      let currentY = arm[0].y;
      const segments = [{ x: currentX, y: currentY }];

      arm.forEach((segment, i) => {
        const endX = currentX + Math.cos(segment.angle) * segment.length;
        const endY = currentY + Math.sin(segment.angle) * segment.length;

        // Draw arm segment
        ctx.beginPath();
        ctx.moveTo(currentX, currentY);
        ctx.lineTo(endX, endY);
        ctx.strokeStyle = '#888';
        ctx.lineWidth = 12 - i * 2;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Draw joint
        ctx.beginPath();
        ctx.arc(currentX, currentY, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#666';
        ctx.fill();
        ctx.strokeStyle = '#444';
        ctx.lineWidth = 2;
        ctx.stroke();

        currentX = endX;
        currentY = endY;
        segments.push({ x: currentX, y: currentY });
      });

      // Draw gripper
      const gripperAngle = arm[2].angle;
      const gripperWidth = 20;
      ctx.save();
      ctx.translate(currentX, currentY);
      ctx.rotate(gripperAngle + Math.PI / 2);

      ctx.fillStyle = '#999';
      ctx.fillRect(-gripperWidth / 2, 0, 5, 25);
      ctx.fillRect(gripperWidth / 2 - 5, 0, 5, 25);

      ctx.restore();

      // Draw boxes
      boxes.forEach(box => {
        if (box.isGrabbed) {
          const endSegment = segments[segments.length - 1];
          box.x = endSegment.x - box.width / 2;
          box.y = endSegment.y - box.height / 2;
        }

        ctx.fillStyle = box.color;
        ctx.fillRect(box.x, box.y, box.width, box.height);
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.strokeRect(box.x, box.y, box.width, box.height);

        // Add shine effect
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.fillRect(box.x, box.y, box.width / 2, box.height / 4);
      });

      // Draw title
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px Arial';
      ctx.textAlign = 'left';
      ctx.fillText('Robotic Arm - Box Sorting Simulation', 20, 40);

      ctx.font = '14px Arial';
      ctx.fillText('Status: ' + animationPhase.toUpperCase(), 20, 70);
    };

    draw();
  }, [arm, boxes, animationPhase, sortedCount]);

  const inverseKinematics = (targetX: number, targetY: number) => {
    const baseX = arm[0].x;
    const baseY = arm[0].y;

    const dx = targetX - baseX;
    const dy = targetY - baseY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    const l1 = arm[0].length;
    const l2 = arm[1].length;
    const l3 = arm[2].length;

    const reachableDistance = Math.min(distance, l1 + l2 + l3 - 10);

    const targetAngle = Math.atan2(dy, dx);
    const cosAngle2 = (reachableDistance * reachableDistance - l1 * l1 - l2 * l2) / (2 * l1 * l2);
    const clampedCos = Math.max(-1, Math.min(1, cosAngle2));
    const angle2 = Math.acos(clampedCos);

    const k1 = l1 + l2 * Math.cos(angle2);
    const k2 = l2 * Math.sin(angle2);
    const angle1 = targetAngle - Math.atan2(k2, k1);

    const endX = baseX + l1 * Math.cos(angle1) + l2 * Math.cos(angle1 + angle2);
    const endY = baseY + l1 * Math.sin(angle1) + l2 * Math.sin(angle1 + angle2);

    const angle3 = Math.atan2(targetY - endY, targetX - endX);

    return [angle1, angle1 + angle2, angle3];
  };

  const animateArm = () => {
    if (isAnimating) return;

    const unsortedBoxes = boxes.filter(b => !b.targetZone);
    if (unsortedBoxes.length === 0) {
      setAnimationPhase('idle');
      return;
    }

    const boxToSort = unsortedBoxes[0];
    setIsAnimating(true);
    setAnimationPhase('moving');

    const pickupX = boxToSort.x + boxToSort.width / 2;
    const pickupY = boxToSort.y + boxToSort.height / 2;

    const colorIndex = colors.indexOf(boxToSort.color);
    const dropZoneX = 540 + colorIndex * 100;
    const dropZoneY = 450 + Math.floor(sortedCount[colorNames[colorIndex] as keyof typeof sortedCount] / 3) * 45;

    let step = 0;
    const totalSteps = 60;

    const animate = () => {
      step++;
      const progress = step / totalSteps;

      if (progress < 0.3) {
        const t = progress / 0.3;
        const targetAngles = inverseKinematics(pickupX, pickupY);
        setArm(prev => prev.map((seg, i) => ({
          ...seg,
          angle: seg.angle + (targetAngles[i] - seg.angle) * 0.1
        })));
      } else if (progress < 0.4) {
        setAnimationPhase('grabbing');
        setBoxes(prev => prev.map(b =>
          b.id === boxToSort.id ? { ...b, isGrabbed: true } : b
        ));
      } else if (progress < 0.7) {
        setAnimationPhase('moving');
        const t = (progress - 0.4) / 0.3;
        const targetAngles = inverseKinematics(dropZoneX, dropZoneY);
        setArm(prev => prev.map((seg, i) => ({
          ...seg,
          angle: seg.angle + (targetAngles[i] - seg.angle) * 0.1
        })));
      } else if (progress < 0.8) {
        setAnimationPhase('placing');
        setBoxes(prev => prev.map(b => {
          if (b.id === boxToSort.id) {
            return {
              ...b,
              isGrabbed: false,
              x: dropZoneX - b.width / 2,
              y: dropZoneY - b.height / 2,
              targetZone: colorNames[colorIndex]
            };
          }
          return b;
        }));
        setSortedCount(prev => ({
          ...prev,
          [colorNames[colorIndex]]: prev[colorNames[colorIndex] as keyof typeof prev] + 1
        }));
      } else {
        const neutralAngles = [Math.PI / 4, Math.PI / 3, 0];
        setArm(prev => prev.map((seg, i) => ({
          ...seg,
          angle: seg.angle + (neutralAngles[i] - seg.angle) * 0.1
        })));
      }

      if (step < totalSteps) {
        requestAnimationFrame(animate);
      } else {
        setIsAnimating(false);
        setCurrentBoxIndex(prev => prev + 1);
        setTimeout(animateArm, 500);
      }
    };

    animate();
  };

  const resetSimulation = () => {
    const initialBoxes: Box[] = [];
    for (let i = 0; i < 12; i++) {
      const color = colors[Math.floor(Math.random() * colors.length)];
      initialBoxes.push({
        id: i,
        color,
        x: 50 + (i % 6) * 60,
        y: 450 + Math.floor(i / 6) * 60,
        width: 40,
        height: 40,
        isGrabbed: false
      });
    }
    setBoxes(initialBoxes);
    setIsAnimating(false);
    setCurrentBoxIndex(0);
    setAnimationPhase('idle');
    setSortedCount({ red: 0, blue: 0, green: 0, yellow: 0 });
    setArm([
      { x: 400, y: 100, length: 120, angle: 0 },
      { x: 0, y: 0, length: 100, angle: 0 },
      { x: 0, y: 0, length: 80, angle: 0 }
    ]);
  };

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0f0f1e',
      padding: '20px',
      boxSizing: 'border-box'
    }}>
      <canvas
        ref={canvasRef}
        width={900}
        height={600}
        style={{
          border: '3px solid #444',
          borderRadius: '8px',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)'
        }}
      />
      <div style={{ marginTop: '20px', display: 'flex', gap: '15px' }}>
        <button
          onClick={animateArm}
          disabled={isAnimating}
          style={{
            padding: '12px 24px',
            fontSize: '16px',
            fontWeight: 'bold',
            cursor: isAnimating ? 'not-allowed' : 'pointer',
            backgroundColor: isAnimating ? '#555' : '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
            transition: 'all 0.3s',
            opacity: isAnimating ? 0.6 : 1
          }}
        >
          {isAnimating ? 'Sorting...' : 'Start Sorting'}
        </button>
        <button
          onClick={resetSimulation}
          style={{
            padding: '12px 24px',
            fontSize: '16px',
            fontWeight: 'bold',
            cursor: 'pointer',
            backgroundColor: '#f44336',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
            transition: 'all 0.3s'
          }}
        >
          Reset
        </button>
      </div>
    </div>
  );
}
