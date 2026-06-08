// hooks/useStepCounter.js
import { useState, useEffect, useRef, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import { stepsDB } from '../db/database';

const isNative = Capacitor.isNativePlatform();

export function useStepCounter() {
  const [steps, setSteps] = useState(0);
  const [isTracking, setIsTracking] = useState(false);
  const [savedData, setSavedData] = useState(null);
  const baselineRef = useRef(null);
  const stepCountRef = useRef(0);
  const lastAccelRef = useRef({ x: 0, y: 0, z: 0 });
  const listenerRef = useRef(null);

  // Load today's saved steps
  const loadToday = useCallback(async () => {
    const data = await stepsDB.getToday();
    if (data) {
      setSavedData(data);
      setSteps(data.count || 0);
      stepCountRef.current = data.count || 0;
    }
  }, []);

  useEffect(() => { loadToday(); }, [loadToday]);

  const startTracking = useCallback(async () => {
    if (!isNative) {
      // Web fallback: simulate step counting with DeviceMotion
      if (window.DeviceMotionEvent) {
        const handleMotion = (e) => {
          const acc = e.accelerationIncludingGravity;
          if (!acc) return;
          const mag = Math.sqrt(acc.x ** 2 + acc.y ** 2 + acc.z ** 2);
          const prev = lastAccelRef.current.mag || 9.8;
          const delta = Math.abs(mag - prev);
          lastAccelRef.current.mag = mag;
          if (delta > 1.5) {
            stepCountRef.current += 1;
            setSteps(stepCountRef.current);
          }
        };
        window.addEventListener('devicemotion', handleMotion);
        listenerRef.current = handleMotion;
        setIsTracking(true);
      }
      return;
    }

    try {
      const platform = Capacitor.getPlatform();
      const { Motion } = await import('@capacitor/motion');

      // Android does not implement Motion.requestPermissions() in the Capacitor Motion plugin.
      // Only request permissions on platforms that support it (iOS / web browsers that expose it).
      if (platform === 'ios') {
        await Motion.requestPermissions();
      } else if (typeof window !== 'undefined' && window.DeviceMotionEvent && typeof window.DeviceMotionEvent.requestPermission === 'function') {
        const permission = await window.DeviceMotionEvent.requestPermission();
        if (permission !== 'granted') {
          throw new Error('Motion permission denied');
        }
      }

      const listener = await Motion.addListener('accel', ({ acceleration }) => {
        const { x, y, z } = acceleration;
        const mag = Math.sqrt(x ** 2 + y ** 2 + z ** 2);

        if (baselineRef.current === null) {
          baselineRef.current = mag;
          return;
        }

        const delta = Math.abs(mag - baselineRef.current);
        baselineRef.current = mag * 0.1 + baselineRef.current * 0.9; // smoothing

        if (delta > 1.5) {
          stepCountRef.current += 1;
          setSteps(stepCountRef.current);

          // Auto-save every 50 steps
          if (stepCountRef.current % 50 === 0) {
            saveSteps(stepCountRef.current);
          }
        }
      });

      listenerRef.current = listener;
      setIsTracking(true);
    } catch (err) {
      console.error('Motion tracking error:', err);
    }
  }, []);

  const stopTracking = useCallback(async () => {
    if (listenerRef.current) {
      if (isNative) {
        listenerRef.current.remove?.();
      } else {
        window.removeEventListener('devicemotion', listenerRef.current);
      }
      listenerRef.current = null;
    }
    setIsTracking(false);
    await saveSteps(stepCountRef.current);
  }, []);

  const saveSteps = useCallback(async (count) => {
    const distanceKm = count * 0.000762; // avg stride
    const caloriesBurned = Math.round(count * 0.04);
    const activeMinutes = Math.round(count / 100);
    const saved = await stepsDB.save({ count, distance_km: distanceKm, calories_burned: caloriesBurned, active_minutes: activeMinutes });
    await loadToday();
  }, [loadToday]);

  const manualAdd = useCallback(async (count) => {
    stepCountRef.current = count;
    setSteps(count);
    await saveSteps(count);
  }, [saveSteps]);

  return { steps, isTracking, savedData, startTracking, stopTracking, manualAdd, loadToday };
}
