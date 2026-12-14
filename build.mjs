// Gera a versão portátil (um único arquivo) com: node build.mjs
import { readFileSync, writeFileSync } from "node:fs";

const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
const data = (name, mime) => "data:" + mime + ";base64," + readFileSync(new URL(name, import.meta.url)).toString("base64");
const images = {
  "img/logo-primefitness.png": "image/png",
  
  "img/sala-musculacao.jpg": "image/jpeg",
  "img/sala-funcional.jpg": "image/jpeg",
  "img/pilates-estudio-amplo.jpg": "image/jpeg",
  "parsero-logo.svg": "image/svg+xml",
};
// As fotos das salas são montadas por nome no código; no arquivo único vão num mapa.
const rooms = Object.fromEntries(["sala-musculacao", "sala-funcional", "pilates-estudio-amplo"].map((n) => [n, data(`img/${n}.jpg`, "image/jpeg")]));
const embed = (text) =>
  Object.entries(images).reduce((out, [name, mime]) => out.replaceAll(name, () => data(name, mime)), text)
    .replaceAll("img/${file}.jpg", () => "${ROOM_PHOTOS[file]}");

const html = read("index.html")
  .replace(/<link rel="stylesheet" href="style.css">/, () => "<style>" + embed(read("style.css")) + "</style>")
  .replace(/<script src="([^"]+)"><\/script>/g, (_, name) => {
    let code = name === "lucide.min.js" ? read(name) : embed(read(name));
    if (name === "gestao.js") code = "const ROOM_PHOTOS = " + JSON.stringify(rooms) + ";\n" + code;
    return "<script>" + code.replaceAll("</script", "<\\/script") + "</script>";
  });

writeFileSync(new URL("../../PrimeFitness.html", import.meta.url), html + "<!--\n" + read("LICENSE-lucide") + "\n-->");
console.log("PrimeFitness.html gerado");
