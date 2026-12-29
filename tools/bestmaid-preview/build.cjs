const fs = require("node:fs");
const path = require("node:path");
const here = __dirname;
const html = fs
  .readFileSync(path.join(here, "index.html"), "utf8")
  .replace(
    /<script src="(preview|app).js"><\/script>/g,
    (_, name) => "<script>\n" + fs.readFileSync(path.join(here, name + ".js"), "utf8") + "\n</script>",
  );
fs.writeFileSync(process.argv[2] || "BestMaid-Preview.html", html);
