document.getElementById("fineForm").addEventListener("submit", async function (e) {
  e.preventDefault();
  const number_plate = document.getElementById("number_plate").value;
  const speed = document.getElementById("speed").value;

  try {
    const response = await fetch("/api/issue-fine", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ number_plate, speed })
    });

    if (!response.ok) throw new Error("Server error");

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fine_${number_plate}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();

    document.getElementById("message").innerText = "Fine issued successfully! PDF downloaded.";
  } catch (err) {
    console.error(err);
    document.getElementById("message").innerText = "Error issuing fine.";
  }
});
