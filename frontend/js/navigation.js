
"use strict";

window.JuanDriveNavigation = {
  init() {
    const links = document.querySelectorAll(".nav-link");
    const pages = document.querySelectorAll(".page-view");
    const title = document.getElementById("pageTitle");
    const sidebar = document.getElementById("sidebar");
    const toggle = document.getElementById("menuToggle");

    function navigate(pageName) {
      const target = document.getElementById("page-" + pageName);

      if (!target) return;

      pages.forEach(page => page.classList.remove("active"));

      links.forEach(link => {
        link.classList.toggle(
          "active",
          link.dataset.page === pageName
        );
      });

      target.classList.add("active");

      const activeLink = document.querySelector(
        `.nav-link[data-page="${pageName}"]`
      );

      title.textContent = activeLink
        ? activeLink.textContent.trim()
        : "Dashboard";

      sidebar.classList.remove("open");

      history.replaceState(
        null,
        "",
        "#" + pageName
      );
    }

    links.forEach(link => {
      link.addEventListener("click", () => {
        navigate(link.dataset.page);
      });
    });

    toggle.addEventListener("click", () => {
      sidebar.classList.toggle("open");
    });

    const initialPage = location.hash.replace("#", "");

    navigate(
      document.getElementById("page-" + initialPage)
        ? initialPage
        : "dashboard"
    );
  }
};

