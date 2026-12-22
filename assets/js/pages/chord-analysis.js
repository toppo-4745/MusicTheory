const searchButton = document.querySelector('form[name="search-chord"] img.search-button');
const input = document.querySelector('form[name="search-chord"] input[name="chord-name"]')
const result = document.querySelector("p.result");

searchButton.addEventListener("click", () => {
    console.log("クリックされました。");
    result.textContent = input.value;
});