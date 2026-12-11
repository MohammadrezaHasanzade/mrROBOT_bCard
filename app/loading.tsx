
export default function Loading() {
  return (
    <div
      role="status"
      aria-label={"درحال بارگذاری ...."}
      className={`flex items-center justify-center absolute top-0 left-0 w-full h-screen backdrop-blur-xs`}
    >
      <span
        aria-hidden="true"
        style={{
          width: 50,
          height: 50,
          borderWidth: 5,
        }}
        className={`animate-spin rounded-full border-solid border-t-transparent border-b-blue-600`}
      />

      <span className="sr-only">{"درحال بارگذاری ...."}</span>
    </div>
  );
}
