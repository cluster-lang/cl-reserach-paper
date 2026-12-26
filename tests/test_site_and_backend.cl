#!/media/alamgir-zk/debian13-hdd/alamgir-zk/Cluster-Family/cluster-lang/bin/cl
import std.fs
import std.process
import std.sysutil

cl_bin := sys_env_get("CL_BIN")
if cl_bin == "" or fs_is_file(cl_bin) == 0:
    cl_bin = "/media/alamgir-zk/debian13-hdd/alamgir-zk/Cluster-Family/cluster-lang/bin/cl"
if fs_is_file(cl_bin) == 0:
    cl_bin = proc_which("cl")

if fs_is_file("bin/research-server") == 0 and fs_is_file("../bin/research-server") == 1:
    fs_chdir("..")

port := 18081
sub_tmp := fs_mktemp_dir("ner_cl_sub")
sample_tex := f"{sub_tmp}/sample.tex"

put "=== [1/3] Building static site with cl ssg ==="
proc_must(proc_run([cl_bin, "ssg", "build", "--clean"]), "cl ssg build failed")

put f"=== [2/3] Starting pure Cluster backend on port {port} ==="
srv_pid := proc_spawn_bg(["./bin/research-server", "--port", f"{port}", "--dist", "dist", "--submissions", sub_tmp])
if srv_pid <= 0:
    put "FAIL: could not start research-server"
    fs_rm_rf(sub_tmp)
    exit(1)

defer:
    proc_kill(srv_pid, 15)
    proc_wait(srv_pid)
    fs_rm_rf(sub_tmp)

wi := 0
while wi < 30:
    hrc, _hb := proc_capture(["curl", "-sf", f"http://127.0.0.1:{port}/api/health"])
    if hrc == 0:
        break
    sys_sleep_ms(100)
    wi = wi + 1

passed := 0
failed := 0
http_fmt := r"%{http_code}"

put "=== [3/3] Testing static routes, binary assets, and Cluster APIs ==="
routes := [
    "/", "/articles/", "/articles/cluster-lang/", "/authors/", "/categories/",
    "/about/", "/submit/", "/search/", "/feed.xml", "/sitemap.xml",
    "/static/style.css", "/static/app.js", "/static/og-default.jpg",
    "/api/health", "/api/articles", "/api/authors", "/api/stats"
]
ri := 0
while ri < list_size(routes):
    url := routes[(ri)]
    rc, code := proc_capture(["curl", "-s", "-o", "/dev/null", "-w", http_fmt, f"http://127.0.0.1:{port}{url}"])
    if rc == 0 and code == "200":
        put f"  PASS {url} -> HTTP {code}"
        passed = passed + 1
    else:
        put f"  FAIL {url} -> expected 200, got {code}"
        failed = failed + 1
    ri = ri + 1

rc404, code404 := proc_capture(["curl", "-s", "-o", "/dev/null", "-w", http_fmt, f"http://127.0.0.1:{port}/nonexistent-route-check"])
if rc404 == 0 and code404 == "404":
    put "  PASS /nonexistent-route-check -> HTTP 404"
    passed = passed + 1
else:
    put f"  FAIL /nonexistent-route-check -> expected 404, got {code404}"
    failed = failed + 1

write_text(sample_tex, r"\documentclass{article}" + "\n" + r"\begin{document}" + "\nPure Cluster Research Paper Test\n" + r"\end{document}" + "\n")
sub_rc, sub_resp := proc_capture([
    "curl", "-s", "-w", "\n" + http_fmt,
    "-F", "firstName=Ada", "-F", "lastName=Lovelace", "-F", "email=ada@analytical.edu",
    "-F", "institution=Analytical Engine Lab", "-F", "title=Notes on the Pure Cluster Engine",
    "-F", "category=Computer Science", "-F", "abstract=A foundational manuscript.",
    "-F", "keywords=cluster,compiler,ssg", "-F", f"manuscript=@{sample_tex}",
    f"http://127.0.0.1:{port}/api/submit"
])
put f"  POST /api/submit (rc={sub_rc}) -> {sub_resp}"

if sub_rc == 0 and fs_is_file(f"{sub_tmp}/NER-2026-1001/metadata.json") == 1:
    put "  PASS multipart manuscript upload & metadata persistence"
    passed = passed + 1
else:
    put "  FAIL multipart manuscript upload"
    failed = failed + 1

put f"=== Summary: {passed} passed, {failed} failed ==="
if failed != 0:
    exit(1)
