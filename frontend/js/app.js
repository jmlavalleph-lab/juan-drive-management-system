
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const dateElement = JuanDriveUtils.element("currentDate");

  dateElement.textContent = JuanDriveUtils.today();

  JuanDriveNavigation.init();

  const refreshButton = JuanDriveUtils.element(
    "refreshDashboard"
  );

  refreshButton.addEventListener("click", () => {
    dateElement.textContent =
      "Last refreshed: " + JuanDriveUtils.today();
  });

  console.info("JUAN DRIVE frontend initialized.");
});

