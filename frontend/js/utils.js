
"use strict";

window.JuanDriveUtils = {
  currency(value) {
    const amount = Number(value);

    if (!Number.isFinite(amount)) {
      return "₱0.00";
    }

    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP"
    }).format(amount);
  },

  date(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("en-PH", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Manila"
    }).format(date);
  },

  today() {
    return new Intl.DateTimeFormat("en-PH", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Manila"
    }).format(new Date());
  },

  element(id) {
    return document.getElementById(id);
  }
};

