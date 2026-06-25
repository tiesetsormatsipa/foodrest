import Image from 'next/image';
import { cn } from '@/lib/utils';

interface FoodrestLogoProps {
  className?: string;
  imageClassName?: string;
  priority?: boolean;
}

export function FoodrestLogo({ className, imageClassName, priority = false }: FoodrestLogoProps) {
  return (
    <span className={cn('inline-flex items-center min-w-0', className)}>
      <span className={cn('relative block h-10 w-32 overflow-hidden rounded-lg bg-dark shadow-sm', imageClassName)}>
        <Image
          src="/images/foodrest-logo.png"
          alt="Foodrest"
          fill
          priority={priority}
          sizes="160px"
          className="object-cover"
        />
      </span>
    </span>
  );
}
