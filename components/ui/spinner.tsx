export default function Spinner() {
  return (
    <div
      role="status"
      aria-label={"درحال بارگذاری ...."}
      className={`flex items-center justify-center relative`}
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
