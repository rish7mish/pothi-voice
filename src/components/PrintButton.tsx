"use client";

export default function PrintButton() {
  return (
    <button className="btn" onClick={() => window.print()}>
      PDF / प्रिंट
    </button>
  );
}
