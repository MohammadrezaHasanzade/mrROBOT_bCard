type IconProps = {
  src: string;
  className?: string;
};

export default function Icon({
  src,
  className = "",
}: IconProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-8 bg-current ${className}`}
      style={{
        maskImage: `url("${src}")`,
        WebkitMaskImage: `url("${src}")`,
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskPosition: "center",
        maskSize: "contain",
        WebkitMaskSize: "contain",
      }}
    />
  );
}