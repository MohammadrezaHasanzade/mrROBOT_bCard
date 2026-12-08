import Image from "next/image";

export type IconProps = {
  src: string;
  alt?: string;
  width?: number;
  height?: number;
  loading?: "lazy" | "eager";
  className?: string;
  draggable?: boolean;
};

export default function Logo({
  src,
  alt = "",
  width = 40,
  height = 40,
  loading = "eager",
  className = "",
  draggable = false,
}: IconProps) {
  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      className={className}
      draggable={draggable}
    />
  );
}