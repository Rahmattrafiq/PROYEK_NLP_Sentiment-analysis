document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll(".fill[data-width]").forEach(function (element) {
    element.style.width = element.dataset.width + "%";
  });

  const tombolHapus = document.getElementById("hapus-ulasan");
  const kolomUlasan = document.getElementById("u");
  const hasilPrediksi = document.querySelector(".result-box");

  if (tombolHapus && kolomUlasan && hasilPrediksi) {
    tombolHapus.addEventListener("click", function () {
      kolomUlasan.value = "";

      hasilPrediksi.innerHTML = `
                <div class="result-title">
                    HASIL PREDIKSI
                </div>

                <div class="result-empty">
                    Hasil prediksi emosi akan tampil di sini
                    setelah kamu memasukkan ulasan.
                </div>
            `;

      document.querySelectorAll(".error").forEach(function (error) {
        error.remove();
      });

      kolomUlasan.focus();
    });
  }

  const fileInput = document.getElementById("berkas");
  const drop = document.getElementById("drop");
  const form = document.getElementById("fcsv");
  const choose = document.getElementById("choose-file");

  if (fileInput && drop && form && choose) {
    choose.addEventListener("click", function () {
      fileInput.click();
    });

    fileInput.addEventListener("change", function () {
      if (fileInput.files.length > 0) {
        form.submit();
      }
    });

    ["dragenter", "dragover"].forEach(function (eventName) {
      drop.addEventListener(eventName, function (event) {
        event.preventDefault();
        drop.classList.add("tarik");
      });
    });

    ["dragleave", "drop"].forEach(function (eventName) {
      drop.addEventListener(eventName, function () {
        drop.classList.remove("tarik");
      });
    });

    drop.addEventListener("drop", function (event) {
      event.preventDefault();

      if (event.dataTransfer.files.length > 0) {
        fileInput.files = event.dataTransfer.files;

        if (fileInput.files.length > 0) {
          form.submit();
        }
      }
    });
  }

  const links = document.querySelectorAll(".side-nav a");

  links.forEach(function (link) {
    link.addEventListener("click", function () {
      links.forEach(function (item) {
        item.removeAttribute("aria-current");
      });

      link.setAttribute("aria-current", "true");
    });
  });
});
