import React from 'react';
import {
  Bot,
  Briefcase,
  Building2,
  Calculator,
  Clapperboard,
  Compass,
  DraftingCompass,
  Dumbbell,
  Factory,
  GraduationCap,
  Headphones,
  Leaf,
  Scale,
  ShoppingBag,
  Sprout,
  Stethoscope,
  Truck,
  UtensilsCrossed,
} from 'lucide-react';
import type { IndustryDefinition } from '../shared/industries.ts';

interface IndustryIconProps {
  name: IndustryDefinition['iconName'];
  className?: string;
  style?: React.CSSProperties;
}

export const IndustryIcon: React.FC<IndustryIconProps> = ({ name, className = 'w-5 h-5', style }) => {
  switch (name) {
    case 'Building2':
      return <Building2 className={className} style={style} aria-hidden="true" />;
    case 'GraduationCap':
      return <GraduationCap className={className} style={style} aria-hidden="true" />;
    case 'Stethoscope':
      return <Stethoscope className={className} style={style} aria-hidden="true" />;
    case 'Headphones':
      return <Headphones className={className} style={style} aria-hidden="true" />;
    case 'Compass':
      return <Compass className={className} style={style} aria-hidden="true" />;
    case 'ShoppingBag':
      return <ShoppingBag className={className} style={style} aria-hidden="true" />;
    case 'Factory':
      return <Factory className={className} style={style} aria-hidden="true" />;
    case 'Bot':
      return <Bot className={className} style={style} aria-hidden="true" />;
    case 'UtensilsCrossed':
      return <UtensilsCrossed className={className} style={style} aria-hidden="true" />;
    case 'Briefcase':
      return <Briefcase className={className} style={style} aria-hidden="true" />;
    case 'Sprout':
      return <Sprout className={className} style={style} aria-hidden="true" />;
    case 'DraftingCompass':
      return <DraftingCompass className={className} style={style} aria-hidden="true" />;
    case 'Calculator':
      return <Calculator className={className} style={style} aria-hidden="true" />;
    case 'Scale':
      return <Scale className={className} style={style} aria-hidden="true" />;
    case 'Truck':
      return <Truck className={className} style={style} aria-hidden="true" />;
    case 'Leaf':
      return <Leaf className={className} style={style} aria-hidden="true" />;
    case 'Clapperboard':
      return <Clapperboard className={className} style={style} aria-hidden="true" />;
    case 'Dumbbell':
      return <Dumbbell className={className} style={style} aria-hidden="true" />;
    default:
      return <Building2 className={className} style={style} aria-hidden="true" />;
  }
};
