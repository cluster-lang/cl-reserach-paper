// ==============================================================================
// Module:      New-Era-Research Pure Cluster Backend Server (server/main.cl)
// Description: Serves the Cluster-SSG static site (dist/) and implements the
//              research journal REST API (/api/health, /api/articles,
//              /api/authors, /api/stats, /api/search, POST /api/submit)
//              with zero external runtime dependencies.
// ==============================================================================

import std.net

extern fn open(path: string, flags: int, mode: int) -> int
extern fn read(fd: int, buf: ptr, count: int) -> int
extern fn write(fd: int, buf: ptr, count: int) -> int
extern fn close(fd: int) -> int
extern fn mkdir(path: string, mode: int) -> int
extern fn recv(fd: int, buf: ptr, len: int, flags: int) -> int
extern fn send(fd: int, buf: ptr, len: int, flags: int) -> int

fn str_starts_with(s: string, pfx: string) -> int:
    ns := string_length(s)
    np := string_length(pfx)
    if np > ns:
        return 0
    mut i: int := 0
    while i < np:
        if byte_at(s, i) != byte_at(pfx, i):
            return 0
        i = i + 1
    return 1

fn str_ends_with(s: string, sfx: string) -> int:
    ns := string_length(s)
    nx := string_length(sfx)
    if nx > ns:
        return 0
    off := ns - nx
    mut i: int := 0
    while i < nx:
        if byte_at(s, off + i) != byte_at(sfx, i):
            return 0
        i = i + 1
    return 1

fn str_find_from(hay: string, needle: string, start: int) -> int:
    nh := string_length(hay)
    nn := string_length(needle)
    if nn == 0:
        return start
    if start < 0 or start + nn > nh:
        return -1
    mut i: int := start
    limit: int := nh - nn
    first: int := byte_at(needle, 0)
    while i <= limit:
        if byte_at(hay, i) == first:
            mut j: int := 1
            while j < nn and byte_at(hay, i + j) == byte_at(needle, j):
                j = j + 1
            if j == nn:
                return i
        i = i + 1
    return -1

fn str_lower(s: string) -> string:
    n := string_length(s)
    if n == 0:
        return ""
    buf := mem_alloc(n + 1)
    mut i: int := 0
    while i < n:
        c := byte_at(s, i)
        if c >= 65 and c <= 90:
            c = c + 32
        ptr_write_u8(ptr_add(buf, i), c)
        i = i + 1
    ptr_write_u8(ptr_add(buf, n), 0)
    return str_from_parts(buf, n)

fn str_replace_all(s: string, old_s: string, new_s: string) -> string:
    no := string_length(old_s)
    if no == 0:
        return s
    mut out: string := ""
    mut pos: int := 0
    ns: int := string_length(s)
    while pos < ns:
        idx := str_find_from(s, old_s, pos)
        if idx < 0:
            out = out + substring(s, pos, ns - pos)
            break
        if idx > pos:
            out = out + substring(s, pos, idx - pos)
        out = out + new_s
        pos = idx + no
    return out

fn parse_int_safe(s: string, fallback: int) -> int:
    n := string_length(s)
    if n == 0:
        return fallback
    mut i: int := 0
    while i < n and (byte_at(s, i) == 32 or byte_at(s, i) == 9):
        i = i + 1
    if i >= n:
        return fallback
    mut val: int := 0
    mut seen: int := 0
    while i < n:
        c := byte_at(s, i)
        if c >= 48 and c <= 57:
            val = val * 10 + (c - 48)
            seen = 1
        else:
            break
        i = i + 1
    if seen == 0:
        return fallback
    return val

fn escape_json(s: string) -> string:
    n := string_length(s)
    mut out: string := ""
    mut i: int := 0
    while i < n:
        c := byte_at(s, i)
        if c == 34:
            out = out + "\\\""
        elif c == 92:
            out = out + "\\\\"
        elif c == 10:
            out = out + "\\n"
        elif c == 13:
            out = out + "\\r"
        elif c == 9:
            out = out + "\\t"
        elif c >= 32:
            out = out + substring(s, i, 1)
        i = i + 1
    return out

fn sanitize_filename(name: string) -> string:
    n := string_length(name)
    if n == 0:
        return "manuscript.bin"
    mut out: string := ""
    mut i: int := 0
    while i < n:
        c := byte_at(name, i)
        if (c >= 48 and c <= 57) or (c >= 65 and c <= 90) or (c >= 97 and c <= 122) or c == 46 or c == 45 or c == 95:
            out = out + substring(name, i, 1)
        else:
            out = out + "_"
        i = i + 1
    if string_length(out) == 0 or str_starts_with(out, ".") == 1:
        return "manuscript_" + out
    return out

fn send_all_bytes(fd: int, buf: ptr, total_len: int) -> int:
    mut sent: int := 0
    while sent < total_len:
        n := send(fd, ptr_add(buf, sent), total_len - sent, 0)
        if n <= 0:
            return -1
        sent = sent + n
    return sent

fn send_http_response(fd: int, status: string, ctype: string, body: string) -> void:
    hdr := "HTTP/1.1 " + status + "\r\nContent-Type: " + ctype + "\r\nContent-Length: " + str(string_length(body)) + "\r\nX-Powered-By: Pure-Cluster-Backend/1.0\r\nAccess-Control-Allow-Origin: *\r\nConnection: close\r\n\r\n"
    full := hdr + body
    _ := tcp_write(fd, full)

fn send_http_file(fd: int, path: string, ctype: string) -> int:
    rfd := open(path, 0, 0)
    if rfd < 0:
        return 0
    cap := 65536
    tmp := mem_alloc(cap)
    chunks := vector[int]()
    while 1 == 1:
        nr := read(rfd, tmp, cap)
        if nr <= 0:
            break
        mut i: int := 0
        while i < nr:
            chunks.push(ptr_read_u8(ptr_add(tmp, i)))
            i = i + 1
    close(rfd)
    mem_free(tmp)

    blen := len(chunks)
    hdr := "HTTP/1.1 200 OK\r\nContent-Type: " + ctype + "\r\nContent-Length: " + str(blen) + "\r\nX-Powered-By: Pure-Cluster-Backend/1.0\r\nConnection: close\r\n\r\n"
    _ := tcp_write(fd, hdr)
    if blen > 0:
        out_buf := mem_alloc(blen)
        mut k: int := 0
        while k < blen:
            ptr_write_u8(ptr_add(out_buf, k), chunks[k])
            k = k + 1
        _ := send_all_bytes(fd, out_buf, blen)
        mem_free(out_buf)
    return 1

fn get_mime_type(path: string) -> string:
    lp := str_lower(path)
    if str_ends_with(lp, ".html") == 1 or str_ends_with(lp, ".htm") == 1: return "text/html; charset=utf-8"
    elif str_ends_with(lp, ".css") == 1: return "text/css; charset=utf-8"
    elif str_ends_with(lp, ".js") == 1: return "application/javascript; charset=utf-8"
    elif str_ends_with(lp, ".json") == 1: return "application/json; charset=utf-8"
    elif str_ends_with(lp, ".xml") == 1: return "application/xml; charset=utf-8"
    elif str_ends_with(lp, ".svg") == 1: return "image/svg+xml"
    elif str_ends_with(lp, ".jpg") == 1 or str_ends_with(lp, ".jpeg") == 1: return "image/jpeg"
    elif str_ends_with(lp, ".png") == 1: return "image/png"
    elif str_ends_with(lp, ".webp") == 1: return "image/webp"
    elif str_ends_with(lp, ".ico") == 1: return "image/x-icon"
    elif str_ends_with(lp, ".txt") == 1: return "text/plain; charset=utf-8"
    elif str_ends_with(lp, ".clb") == 1: return "application/octet-stream"
    return "application/octet-stream"

fn resolve_static_path(dist_dir: string, raw_path: string) -> string:
    mut p: string := str_replace_all(raw_path, "..", "")
    if p == "/" or p == "":
        return dist_dir + "/index.html"
    if str_starts_with(p, "/") == 0:
        p = "/" + p
    // Trim trailing slash for candidate checks
    mut p_trim: string := p
    while string_length(p_trim) > 1 and str_ends_with(p_trim, "/") == 1:
        p_trim = substring(p_trim, 0, string_length(p_trim) - 1)

    c1 := dist_dir + p_trim
    if file_exists(c1) == 1 and str_ends_with(p, "/") == 0:
        // Could be a directory or a file; check index.html inside first
        c1_idx := c1 + "/index.html"
        if file_exists(c1_idx) == 1:
            return c1_idx
        return c1
    c2 := dist_dir + p_trim + "/index.html"
    if file_exists(c2) == 1:
        return c2
    c3 := dist_dir + p_trim + ".html"
    if file_exists(c3) == 1:
        return c3
    // Alias /articles/*.jpg, /authors/*.jpg, /favicon.*, /og-default.jpg -> /static/...
    c_static := dist_dir + "/static" + p_trim
    if file_exists(c_static) == 1:
        return c_static
    return ""

fn extract_header_value(hdr_block: string, key_lower: string) -> string:
    hl := str_lower(hdr_block)
    idx := str_find_from(hl, key_lower + ":", 0)
    if idx < 0:
        return ""
    mut vs: int := idx + string_length(key_lower) + 1
    nh := string_length(hdr_block)
    while vs < nh and (byte_at(hdr_block, vs) == 32 or byte_at(hdr_block, vs) == 9):
        vs = vs + 1
    mut ve: int := str_find_from(hdr_block, "\r\n", vs)
    if ve < 0:
        ve = nh
    return substring(hdr_block, vs, ve - vs)

fn extract_boundary(content_type: string) -> string:
    idx := str_find_from(content_type, "boundary=", 0)
    if idx < 0:
        return ""
    mut b: string := substring(content_type, idx + 9, string_length(content_type) - idx - 9)
    sc := str_find_from(b, ";", 0)
    if sc >= 0:
        b = substring(b, 0, sc)
    b = str_replace_all(b, "\"", "")
    b = str_replace_all(b, " ", "")
    return b

fn read_full_http_request(cfd: int) -> string:
    buf_cap := 65536
    rbuf := mem_alloc(buf_cap)
    mut total: string := ""
    mut hdr_end: int := -1
    mut content_len: int := 0
    mut tries: int := 0

    while tries < 2048:
        nr := recv(cfd, rbuf, buf_cap, 0)
        if nr <= 0:
            break
        chunk_buf := mem_alloc(nr + 1)
        mut i: int := 0
        while i < nr:
            ptr_write_u8(ptr_add(chunk_buf, i), ptr_read_u8(ptr_add(rbuf, i)))
            i = i + 1
        ptr_write_u8(ptr_add(chunk_buf, nr), 0)
        total = total + str_from_parts(chunk_buf, nr)

        if hdr_end < 0:
            he := str_find_from(total, "\r\n\r\n", 0)
            if he >= 0:
                hdr_end = he + 4
                hdr_str := substring(total, 0, he)
                cl_str := extract_header_value(hdr_str, "content-length")
                content_len = parse_int_safe(cl_str, 0)
        if hdr_end >= 0 and string_length(total) >= hdr_end + content_len:
            break
        tries = tries + 1

    mem_free(rbuf)
    return total

fn write_raw_string_file(path: string, data: string) -> int:
    // O_WRONLY | O_CREAT | O_TRUNC = 1 | 64 | 512 = 577, mode 0644 = 420
    wfd := open(path, 577, 420)
    if wfd < 0:
        return 0
    n := string_length(data)
    if n > 0:
        buf := mem_alloc(n)
        mut i: int := 0
        while i < n:
            ptr_write_u8(ptr_add(buf, i), byte_at(data, i))
            i = i + 1
        mut written: int := 0
        while written < n:
            nw := write(wfd, ptr_add(buf, written), n - written)
            if nw <= 0:
                break
            written = written + nw
        mem_free(buf)
    close(wfd)
    return 1

fn handle_submit_api(cfd: int, hdr_str: string, body: string, subs_dir: string, sub_seq: int) -> void:
    ctype := extract_header_value(hdr_str, "content-type")
    boundary := extract_boundary(ctype)
    if string_length(boundary) == 0:
        send_http_response(cfd, "400 Bad Request", "application/json; charset=utf-8", "{\"ok\":false,\"error\":\"Expected multipart/form-data with boundary\"}")
        return

    delim := "--" + boundary
    fields := dict[string, string]()
    mut uploaded_name: string := ""
    mut uploaded_bytes: string := ""

    mut pos: int := str_find_from(body, delim, 0)
    while pos >= 0:
        part_start := pos + string_length(delim)
        if part_start + 2 <= string_length(body) and substring(body, part_start, 2) == "--":
            break
        mut p_off: int := part_start
        if p_off + 2 <= string_length(body) and substring(body, p_off, 2) == "\r\n":
            p_off = p_off + 2
        next_pos := str_find_from(body, "\r\n" + delim, p_off)
        if next_pos < 0:
            break
        part := substring(body, p_off, next_pos - p_off)
        ph_end := str_find_from(part, "\r\n\r\n", 0)
        if ph_end >= 0:
            ph := substring(part, 0, ph_end)
            pdata := substring(part, ph_end + 4, string_length(part) - ph_end - 4)
            ni := str_find_from(ph, "name=\"", 0)
            if ni >= 0:
                ns := ni + 6
                ne := str_find_from(ph, "\"", ns)
                if ne > ns:
                    fname := substring(ph, ns, ne - ns)
                    fi := str_find_from(ph, "filename=\"", 0)
                    if fi >= 0:
                        fs := fi + 10
                        fe := str_find_from(ph, "\"", fs)
                        if fe > fs:
                            orig_file := substring(ph, fs, fe - fs)
                            if fname == "manuscript" and string_length(orig_file) > 0:
                                uploaded_name = sanitize_filename(orig_file)
                                uploaded_bytes = pdata
                    else:
                        fields[fname] = pdata
        pos = next_pos + 2

    title := fields.get("title", "Untitled Manuscript")
    first_name := fields.get("firstName", "")
    last_name := fields.get("lastName", "")
    email := fields.get("email", "")
    institution := fields.get("institution", "")
    category := fields.get("category", "Other")
    abstract_txt := fields.get("abstract", "")
    keywords := fields.get("keywords", "")

    if string_length(title) == 0 or string_length(email) == 0:
        send_http_response(cfd, "400 Bad Request", "application/json; charset=utf-8", "{\"ok\":false,\"error\":\"Missing required fields (title, email)\"}")
        return

    sub_id := "NER-2026-" + str(1000 + sub_seq)
    sub_folder := subs_dir + "/" + sub_id
    d1 := mkdir(subs_dir, 493)
    d2 := mkdir(sub_folder, 493)

    mut saved_bytes: int := 0
    if string_length(uploaded_name) > 0 and string_length(uploaded_bytes) > 0:
        wr1 := write_raw_string_file(sub_folder + "/" + uploaded_name, uploaded_bytes)
        saved_bytes = string_length(uploaded_bytes)

    mut meta_json: string := "{\n  \"submission_id\": \"" + escape_json(sub_id) + "\",\n"
    meta_json = meta_json + "  \"title\": \"" + escape_json(title) + "\",\n"
    meta_json = meta_json + "  \"author\": \"" + escape_json(first_name + " " + last_name) + "\",\n"
    meta_json = meta_json + "  \"email\": \"" + escape_json(email) + "\",\n"
    meta_json = meta_json + "  \"institution\": \"" + escape_json(institution) + "\",\n"
    meta_json = meta_json + "  \"category\": \"" + escape_json(category) + "\",\n"
    meta_json = meta_json + "  \"keywords\": \"" + escape_json(keywords) + "\",\n"
    meta_json = meta_json + "  \"abstract\": \"" + escape_json(abstract_txt) + "\",\n"
    meta_json = meta_json + "  \"manuscript_file\": \"" + escape_json(uploaded_name) + "\",\n"
    meta_json = meta_json + "  \"bytes_saved\": " + str(saved_bytes) + "\n}\n"
    wr2 := write_raw_string_file(sub_folder + "/metadata.json", meta_json)

    resp_json := "{\"ok\":true,\"submission_id\":\"" + escape_json(sub_id) + "\",\"title\":\"" + escape_json(title) + "\",\"filename\":\"" + escape_json(uploaded_name) + "\",\"bytes_saved\":" + str(saved_bytes) + "}"
    send_http_response(cfd, "201 Created", "application/json; charset=utf-8", resp_json)

fn main() -> int:
    mut port: int := 8080
    mut dist_dir: string := "dist"
    mut subs_dir: string := "submissions"
    argc := sys_argc()
    mut i: int := 0
    while i < argc:
        a := sys_arg(i)
        if (a == "--port" or a == "-p") and i + 1 < argc:
            i = i + 1
            port = parse_int_safe(sys_arg(i), 8080)
        elif a == "--dist" and i + 1 < argc:
            i = i + 1
            dist_dir = sys_arg(i)
        elif a == "--submissions" and i + 1 < argc:
            i = i + 1
            subs_dir = sys_arg(i)
        i = i + 1

    lfd := net_tcp_listen_pure(port)
    if lfd < 0:
        println("Error: could not bind TCP port " + str(port))
        return 1

    println("=================================================================")
    println("  New-Era-Research · Pure Cluster Web & Submission Server")
    println("  Listening:   http://localhost:" + str(port))
    println("  Static Dist: " + dist_dir + "/")
    println("  Submissions: " + subs_dir + "/")
    println("  Endpoints:   /api/health, /api/articles, /api/authors, /api/submit")
    println("=================================================================")

    mut sub_seq: int := 1
    while 1 == 1:
        cfd := net_tcp_accept_pure(lfd)
        if cfd < 0:
            continue
        raw := read_full_http_request(cfd)
        rlen := string_length(raw)
        if rlen < 8:
            tcp_close(cfd)
            continue

        he := str_find_from(raw, "\r\n\r\n", 0)
        mut hdr_str: string := raw
        mut body: string := ""
        if he >= 0:
            hdr_str = substring(raw, 0, he)
            body = substring(raw, he + 4, rlen - he - 4)

        sp1 := str_find_from(hdr_str, " ", 0)
        if sp1 < 0:
            tcp_close(cfd)
            continue
        method := substring(hdr_str, 0, sp1)
        sp2 := str_find_from(hdr_str, " ", sp1 + 1)
        if sp2 < 0:
            tcp_close(cfd)
            continue
        full_url := substring(hdr_str, sp1 + 1, sp2 - sp1 - 1)
        qidx := str_find_from(full_url, "?", 0)
        mut req_path: string := full_url
        if qidx >= 0:
            req_path = substring(full_url, 0, qidx)

        if method == "OPTIONS":
            send_http_response(cfd, "204 No Content", "text/plain", "")
        elif req_path == "/favicon.ico":
            _ := send_http_file(cfd, dist_dir + "/static/favicon.svg", "image/svg+xml")
        elif req_path == "/api/health":
            send_http_response(cfd, "200 OK", "application/json; charset=utf-8", "{\"ok\":true,\"service\":\"new-era-research\",\"engine\":\"Pure Cluster (--llvm -O3)\",\"port\":" + str(port) + "}")
        elif req_path == "/api/articles":
            idx_path := dist_dir + "/search-index.json"
            if file_exists(idx_path) == 1:
                send_http_response(cfd, "200 OK", "application/json; charset=utf-8", file_read(idx_path))
            else:
                send_http_response(cfd, "200 OK", "application/json; charset=utf-8", "[]")
        elif req_path == "/api/authors":
            auth_path := "site/data/authors.json"
            if file_exists(auth_path) == 1:
                send_http_response(cfd, "200 OK", "application/json; charset=utf-8", file_read(auth_path))
            else:
                send_http_response(cfd, "200 OK", "application/json; charset=utf-8", "[]")
        elif req_path == "/api/stats":
            send_http_response(cfd, "200 OK", "application/json; charset=utf-8", "{\"published_articles\":3,\"verified_authors\":3,\"research_fields\":2,\"submissions_received\":" + str(sub_seq - 1) + "}")
        elif req_path == "/api/submit" and method == "POST":
            handle_submit_api(cfd, hdr_str, body, subs_dir, sub_seq)
            sub_seq = sub_seq + 1
        else:
            target := resolve_static_path(dist_dir, req_path)
            if string_length(target) > 0:
                _ := send_http_file(cfd, target, get_mime_type(target))
            else:
                p404 := dist_dir + "/404.html"
                if file_exists(p404) == 1:
                    send_http_response(cfd, "404 Not Found", "text/html; charset=utf-8", file_read(p404))
                else:
                    send_http_response(cfd, "404 Not Found", "text/plain; charset=utf-8", "404 Not Found")
        tcp_close(cfd)
    return 0
