"use client";

import { useEffect } from "react";

export default function ScrollReveal() {
  useEffect(() => {
    const sections = document.querySelectorAll<HTMLElement>(
      ".samuel-startup-proof, .samuel-startup-how, .samuel-startup-benefits, .samuel-startup-preview, .samuel-startup-faq, .samuel-startup-final"
    );
    if (!("IntersectionObserver" in window)) {
      sections.forEach(section => section.classList.add("ss-reveal-visible"));
      return;
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("ss-reveal-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -7% 0px", threshold: 0.08 });
    sections.forEach(section => {
      section.classList.add("ss-reveal");
      observer.observe(section);
    });
    return () => observer.disconnect();
  }, []);

  return null;
}
