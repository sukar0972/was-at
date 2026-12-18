import Image from 'next/image';
import appIcon from '../app/apple-icon.png';

export function BrandMark({ size = 32 }) {
  return (
    <Image
      src={appIcon}
      alt=""
      width={size}
      height={size}
      className="vt-brand-mark"
      style={{ width: size, height: size, borderRadius: size * 0.25 }}
      unoptimized
    />
  );
}
