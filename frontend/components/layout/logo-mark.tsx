import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export function LogoMark({ href = '/', className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className="inline-flex items-center">
      <Image
        src="/logo.svg"
        alt="Zaki Mode"
        width={183}
        height={27}
        className={cn('w-auto', className ?? 'h-6 md:h-7')}
        priority
      />
    </Link>
  );
}
