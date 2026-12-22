import {
  AlertTriangle,
  Bath,
  Bed,
  Droplets,
  Fan,
  HeartPulse,
  LifeBuoy,
  Lightbulb,
  Phone,
  Pill,
  Plug,
  Bell,
  ShieldAlert,
  Stethoscope,
  Thermometer,
  Utensils,
} from 'lucide-react';
import type { CommunicationCard, SmartHomeDeviceType } from '../types/deviceTypes';

export function CardIcon({
  name,
  className = 'h-6 w-6',
}: {
  name: CommunicationCard['iconName'];
  className?: string;
}) {
  switch (name) {
    case 'droplets':
      return <Droplets className={className} />;
    case 'utensils':
      return <Utensils className={className} />;
    case 'bath':
      return <Bath className={className} />;
    case 'life-buoy':
      return <LifeBuoy className={className} />;
    case 'pill':
      return <Pill className={className} />;
    case 'heart-pulse':
      return <HeartPulse className={className} />;
    case 'bed':
      return <Bed className={className} />;
    case 'stethoscope':
      return <Stethoscope className={className} />;
    case 'lightbulb':
      return <Lightbulb className={className} />;
    case 'fan':
      return <Fan className={className} />;
    case 'phone':
      return <Phone className={className} />;
    case 'alert-triangle':
      return <AlertTriangle className={className} />;
  }
}

export function SmartHomeIcon({
  type,
  className = 'h-5 w-5',
}: {
  type: SmartHomeDeviceType;
  className?: string;
}) {
  switch (type) {
    case 'light':
      return <Lightbulb className={className} />;
    case 'fan':
      return <Fan className={className} />;
    case 'plug':
      return <Plug className={className} />;
    case 'doorbell':
      return <Bell className={className} />;
    case 'alarm':
      return <ShieldAlert className={className} />;
    case 'climate':
      return <Thermometer className={className} />;
  }
}
