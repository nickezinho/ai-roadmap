#!/usr/bin/env python3
"""Valida o seed do currículo contra docs/CONTRACTS.md.

Uso:
    python3 docs/curriculum/validate.py                  # estrutura + execução
    python3 docs/curriculum/validate.py --no-exec        # só estrutura
    python3 docs/curriculum/validate.py --python CAMINHO # interpretador com NumPy

Requer PyYAML no Python que roda este script. As soluções e os exemplos das aulas
rodam em subprocesso, com o interpretador de --python. O que depende de biblioteca
ausente nesse interpretador é listado como NÃO EXECUTADO, nunca como aprovado.
Sai com código 1 se houver erro.
"""
import argparse
import datetime
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
CUR = ROOT / "curriculum"
CONTRACTS = ROOT / "docs" / "CONTRACTS.md"

SECTIONS = ["Intuição", "Explicação técnica", "Exemplos práticos", "Erros comuns", "Resumo"]
MIN_LESSON_WORDS = 700
SLUG = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
CATEGORIES = {"foundations", "data", "ml", "deep-learning", "language", "systems",
              "production", "specialization"}

MODULE_KEYS = {"slug", "number", "title", "category", "content_status", "summary", "objectives",
               "estimated_hours", "prerequisites", "skills", "labs", "outline"}
LESSON_KEYS = {"slug", "title", "order", "objective", "estimated_minutes", "required", "skills",
               "labs", "challenges", "resources"}
QUIZ_KEYS = {"slug", "kind", "title", "pass_score", "questions"}
QUESTION_KEYS = {"slug", "type", "prompt", "answer", "explanation", "skill"}
CHALLENGE_KEYS = {"slug", "title", "difficulty", "runtime", "packages", "required", "statement",
                  "constraints", "examples", "starter_code", "entrypoint", "tests", "hints",
                  "reference_solution", "solution_explanation"}
TEST_KEYS = {"name", "args", "expected", "tolerance", "hidden"}
PROJECT_KEYS = {"slug", "title", "description", "motivation", "requirements", "architecture",
                "milestones", "constraints", "deliverables", "testing", "metrics", "rubric",
                "extensions", "estimated_hours"}
RESOURCE_KEYS = {"slug", "title", "provider", "url", "type", "language", "access", "difficulty",
                 "topics", "estimated_minutes", "description", "verified_at"}
RULES = {"module_completed", "module_mastered", "project_submitted", "streak_days",
         "challenges_passed"}

errors, warnings, not_run = [], [], []


def err(where, msg):
    errors.append(f"{where}: {msg}")


class Loader(yaml.SafeLoader):
    """SafeLoader que recusa chave duplicada, que o YAML comum engole em silêncio."""


def _mapping(loader, node, deep=False):
    seen = set()
    for key_node, _ in node.value:
        key = loader.construct_object(key_node, deep=True)
        if key in seen:
            raise yaml.constructor.ConstructorError(
                None, None, f"chave duplicada: {key!r}", key_node.start_mark)
        seen.add(key)
    return yaml.SafeLoader.construct_mapping(loader, node, deep)


Loader.add_constructor(yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG, _mapping)


def load(path, text=None):
    where = path.relative_to(ROOT)
    if text is None:
        if not path.exists():
            err(where, "arquivo ausente")
            return {}
        text = path.read_text(encoding="utf-8")
    try:
        data = yaml.load(text, Loader)
    except yaml.YAMLError as exc:
        err(where, f"YAML inválido: {exc}")
        return {}
    if not isinstance(data, dict):
        err(where, "a raiz deve ser um mapeamento")
        return {}
    return data


def keys(where, obj, required, optional=()):
    if not isinstance(obj, dict):
        err(where, "deveria ser um mapeamento")
        return False
    for k in sorted(required - obj.keys()):
        err(where, f"campo ausente: {k}")
    for k in sorted(obj.keys() - required - set(optional)):
        err(where, f"campo fora do contrato: {k}")
    for k in sorted(required & obj.keys()):
        if obj[k] is None or (isinstance(obj[k], str) and not obj[k].strip()):
            err(where, f"campo vazio: {k}")
    return required <= obj.keys()


def enum(where, obj, key, allowed):
    if obj.get(key) not in allowed:
        err(where, f"{key}={obj.get(key)!r} fora de {sorted(allowed)}")


registry = {}


def register(kind, slug, where):
    if not isinstance(slug, str) or not SLUG.match(slug):
        err(where, f"slug inválido: {slug!r}")
        return
    bucket = registry.setdefault(kind, {})
    if slug in bucket:
        err(where, f"slug de {kind} repetido: {slug} (já em {bucket[slug]})")
    bucket[slug] = where


def refs(where, slugs, kind):
    for s in slugs or []:
        if s not in registry.get(kind, {}):
            err(where, f"{kind} inexistente: {s}")


def contract_labs():
    text = CONTRACTS.read_text(encoding="utf-8")
    body = text.split("## 3. Slugs dos laboratórios", 1)[1]
    return {s for s in re.split(r"[\s,.]+", body) if SLUG.match(s)}


def find_cycle(graph):
    state, stack = {}, []

    def visit(n):
        state[n] = 1
        stack.append(n)
        for p in graph.get(n, []):
            if state.get(p) == 1:
                return stack[stack.index(p):] + [p]
            if p in graph and p not in state:
                found = visit(p)
                if found:
                    return found
        stack.pop()
        state[n] = 2
        return None

    for node in graph:
        if node not in state:
            found = visit(node)
            if found:
                return found
    return None


def strip_code(md):
    md = re.sub(r"^```.*?^```[ \t]*$", "", md, flags=re.S | re.M)
    return re.sub(r"`[^`\n]*`", "", md)


def no_html(where, text):
    prose = re.sub(r"\$\$.*?\$\$|\$[^$\n]+\$", "", strip_code(text), flags=re.S)
    if re.search(r"</?[a-zA-Z][^>\n]*>", prose):
        err(where, "HTML bruto no texto")


def balanced_math(where, text):
    if strip_code(text).replace("\\$", "").count("$") % 2:
        err(where, "delimitadores $ desbalanceados")


def prose_fields(where, *texts):
    for t in texts:
        if isinstance(t, str):
            no_html(where, t)
            balanced_math(where, t)


# ---------------------------------------------------------------- estrutura

def check_lesson(path, module):
    where = path.relative_to(ROOT)
    raw = path.read_text(encoding="utf-8")
    m = re.match(r"---\n(.*?)\n---\n(.*)", raw, re.S)
    if not m:
        err(where, "frontmatter ausente")
        return None
    meta, body = load(path, m[1]), m[2]
    if not keys(where, meta, LESSON_KEYS):
        return None
    register("lesson", meta["slug"], where)
    if path.name != f"{meta['order']:02d}-{meta['slug']}.md":
        err(where, "nome do arquivo não bate com order e slug")
    heads = re.findall(r"^## (.+?)\s*$", re.sub(r"^```.*?^```[ \t]*$", "", body, flags=re.S | re.M),
                       re.M)
    if [h for h in heads if h in SECTIONS] != SECTIONS:
        err(where, f"seções obrigatórias ausentes, repetidas ou fora de ordem: {heads}")
    prose = strip_code(body)
    words = len(prose.split())
    if words < MIN_LESSON_WORDS:
        err(where, f"aula curta: {words} palavras")
    for name, part in zip(heads, re.split(r"^## .+$", prose, flags=re.M)[1:]):
        if name in SECTIONS and len(part.split()) < 50:
            err(where, f"seção '{name}' rasa: {len(part.split())} palavras")
    no_html(where, body)
    balanced_math(where, body)
    directives = re.findall(r"^::.*$", prose, re.M)
    embedded = {"lab": [], "check": []}
    for d in directives:
        hit = re.fullmatch(r'::(?:(lab)\{slug|(check)\{question)="([a-z0-9-]+)"\}', d)
        if not hit:
            err(where, f"diretiva inválida: {d}")
            continue
        embedded[hit[1] or hit[2]].append(hit[3])
    if set(embedded["lab"]) != set(meta["labs"]):
        err(where, f"labs do frontmatter {meta['labs']} != embutidos {embedded['lab']}")
    for lab in meta["labs"]:
        if lab not in module.get("labs", []):
            err(where, f"lab {lab} não está em module.yaml")
    own = {s["slug"] for s in module.get("skills", [])}
    for s in meta["skills"]:
        if s not in own:
            err(where, f"skill {s} não pertence ao módulo")
    if not meta["challenges"]:
        err(where, "aula sem desafio")
    for r in meta["resources"]:
        keys(f"{where} resources", r, {"slug", "sections", "why"})
    return {"where": where, "meta": meta, "body": body, "checks": embedded["check"],
            "words": words}


def check_quizzes(path, module):
    where = path.relative_to(ROOT)
    out = load(path).get("quizzes", [])
    own = {s["slug"] for s in module.get("skills", [])}
    for q in out:
        w = f"{where}#{q.get('slug')}"
        optional = {"lesson"} if q.get("kind") == "lesson" else ()
        if not keys(w, q, QUIZ_KEYS | set(optional)):
            continue
        register("quiz", q["slug"], w)
        enum(w, q, "kind", {"lesson", "module", "mastery", "placement"})
        for item in q["questions"]:
            wq = f"{w}/{item.get('slug')}"
            choice = item.get("type") in ("single", "multiple")
            if not keys(wq, item, QUESTION_KEYS | ({"options"} if choice else set())):
                continue
            register("question", item["slug"], wq)
            enum(wq, item, "type", {"single", "multiple", "numeric"})
            prose_fields(wq, item["prompt"], item["explanation"])
            if item["skill"] not in own:
                err(wq, f"skill {item['skill']} não pertence ao módulo")
            if choice:
                ids = [o["id"] for o in item["options"]]
                texts = [o["text"] for o in item["options"]]
                for t in texts:
                    if not isinstance(t, str):
                        err(wq, f"texto de opção não é string: {t!r}")
                    prose_fields(wq, t)
                if len(set(ids)) != len(ids) or len(set(map(str, texts))) != len(texts):
                    err(wq, "opções repetidas")
                if len(ids) < 3:
                    err(wq, "menos de três opções")
                if not item["answer"] or not set(item["answer"]) <= set(ids):
                    err(wq, "gabarito não existe nas opções")
                if item["type"] == "single" and len(item["answer"]) != 1:
                    err(wq, "single exige exatamente uma resposta")
            else:
                ans = item["answer"]
                if not (isinstance(ans, dict) and ans.keys() == {"value", "tolerance"}
                        and all(isinstance(v, (int, float)) for v in ans.values())):
                    err(wq, "numeric exige {value, tolerance} numéricos")
    return out


def has_fraction(v):
    if isinstance(v, float):
        return not v.is_integer()
    if isinstance(v, list):
        return any(map(has_fraction, v))
    if isinstance(v, dict):
        return any(map(has_fraction, v.values()))
    return False


def check_challenges(path):
    where = path.relative_to(ROOT)
    out = load(path).get("challenges", [])
    for c in out:
        w = f"{where}#{c.get('slug')}"
        if not keys(w, c, CHALLENGE_KEYS):
            continue
        register("challenge", c["slug"], w)
        enum(w, c, "difficulty", {"easy", "medium", "hard"})
        enum(w, c, "runtime", {"pyodide", "local"})
        prose_fields(w, c["statement"], c["solution_explanation"], *c["hints"])
        for e in c["examples"]:
            keys(f"{w} examples", e, {"input", "output", "explanation"})
        if len(c["tests"]) < 4 or not any(t.get("hidden") for t in c["tests"]):
            err(w, "são necessários quatro testes ou mais, com ao menos um oculto")
        names = [t.get("name") for t in c["tests"]]
        if len(set(names)) != len(names):
            err(w, "nomes de teste repetidos")
        for t in c["tests"]:
            wt = f"{w}/{t.get('name')}"
            if t.keys() != TEST_KEYS:
                err(wt, f"campos do teste diferentes do contrato: {sorted(t.keys() ^ TEST_KEYS)}")
                continue
            if has_fraction(t["expected"]) and t["tolerance"] is None:
                err(wt, "esperado fracionário sem tolerance")
            try:
                json.dumps([t["args"], t["expected"]], allow_nan=False)
            except (TypeError, ValueError) as exc:
                err(wt, f"não serializa em JSON: {exc}")
        for field in ("starter_code", "reference_solution"):
            try:
                compile(c[field], f"{c['slug']}.{field}", "exec")
            except SyntaxError as exc:
                err(w, f"{field} não compila: {exc}")
            if f"def {c['entrypoint']}(" not in c[field]:
                err(w, f"{field} não define {c['entrypoint']}")
    return out


def check_project(path):
    where = path.relative_to(ROOT)
    p = load(path)
    if not keys(where, p, PROJECT_KEYS):
        return
    register("project", p["slug"], where)
    seen = set()
    for m in p["milestones"]:
        keys(f"{where} milestones", m, {"slug", "title", "description"})
        if m["slug"] in seen or not SLUG.match(m["slug"]):
            err(where, f"marco com slug inválido ou repetido: {m['slug']}")
        seen.add(m["slug"])
    if sum(r["weight"] for r in p["rubric"]) != 100:
        err(where, "pesos da rubrica não somam 100")
    for r in p["rubric"]:
        keys(f"{where} rubric", r, {"criterion", "weight", "levels"})
        scores = [lv["score"] for lv in r["levels"]]
        if scores != sorted(set(scores)):
            err(where, f"níveis fora de ordem em {r['criterion']}")


def check_structure():
    labs = contract_labs()
    modules, lessons, challenges, flash = [], [], [], 0
    for r in load(CUR / "resources.yaml").get("resources", []):
        w = f"resources#{r.get('slug')}"
        if not keys(w, r, RESOURCE_KEYS, {"free_alternative"}):
            continue
        register("resource", r["slug"], w)
        enum(w, r, "type", {"course", "video", "article", "docs", "book", "paper"})
        enum(w, r, "language", {"pt", "en"})
        enum(w, r, "access", {"free", "freemium", "paid"})
        enum(w, r, "difficulty", {"beginner", "intermediate", "advanced"})
        if not r["url"].startswith("https://"):
            err(w, "URL sem https")
        try:
            datetime.date.fromisoformat(r["verified_at"])
        except (TypeError, ValueError):
            err(w, "verified_at deve ser string AAAA-MM-DD")
        if r["access"] == "paid" and "free_alternative" not in r:
            err(w, "recurso pago sem free_alternative")

    dirs = sorted(p for p in (CUR / "modules").iterdir() if p.is_dir())
    quiz_by_module = {}
    for d in dirs:
        where = (d / "module.yaml").relative_to(ROOT)
        m = load(d / "module.yaml")
        if not keys(where, m, MODULE_KEYS):
            continue
        modules.append(m)
        register("module", m["slug"], where)
        enum(where, m, "category", CATEGORIES)
        enum(where, m, "content_status", {"complete", "partial", "outline"})
        if d.name != f"{m['number']:02d}-{m['slug']}":
            err(where, "pasta não bate com number e slug")
        for s in m["skills"]:
            keys(f"{where} skills", s, {"slug", "title"})
            register("skill", s["slug"], where)
        for lab in m["labs"]:
            if lab not in labs:
                err(where, f"lab fora do contrato: {lab}")
        for o in m["outline"]:
            keys(f"{where} outline", o, {"topic", "planned_lesson_slug"})
            register("planned", o["planned_lesson_slug"], where)
        files = sorted((d / "lessons").glob("*.md")) if (d / "lessons").exists() else []
        if m["content_status"] == "outline":
            if files or not m["outline"]:
                err(where, "módulo outline não pode ter aulas e precisa de tópicos planejados")
            continue
        if m["content_status"] == "complete" and m["outline"]:
            err(where, "complete com tópicos ainda em outline")
        if m["content_status"] == "partial" and not (files and m["outline"]):
            err(where, "partial precisa de aulas e de tópicos em outline")
        mine = [x for x in (check_lesson(f, m) for f in files) if x]
        if [x["meta"]["order"] for x in mine] != list(range(1, len(mine) + 1)):
            err(where, "ordem das aulas com buracos")
        lessons += mine
        quizzes = check_quizzes(d / "quizzes.yaml", m)
        quiz_by_module[m["slug"]] = quizzes
        for kind in ("module", "mastery"):
            if sum(q.get("kind") == kind for q in quizzes) != 1:
                err(where, f"deve haver exatamente um quiz {kind}")
        if sum(q.get("kind") == "placement" for q in quizzes) > 1:
            err(where, "mais de um quiz placement")
        for q in quizzes:
            if q.get("kind") in ("module", "mastery", "placement"):
                asked = {i.get("skill") for i in q.get("questions", [])}
                for sk in m["skills"]:
                    if sk["slug"] not in asked:
                        err(where, f"quiz {q['kind']} não avalia a skill {sk['slug']}")
        mine_slugs = [x["meta"]["slug"] for x in mine]
        quiz_lessons = [q.get("lesson") for q in quizzes if q.get("kind") == "lesson"]
        if sorted(quiz_lessons) != sorted(mine_slugs):
            err(where, "cada aula precisa de exatamente um quiz próprio")
        # Contrato v1.1: só perguntas de quiz kind=lesson são reveladas pelo endpoint de check.
        kind_of = {q["slug"]: z["kind"] for z in quizzes for q in z["questions"]}
        for x in mine:
            for c in x["checks"]:
                if c not in kind_of:
                    err(x["where"], f"check aponta para pergunta inexistente: {c}")
                elif kind_of[c] != "lesson":
                    err(x["where"], f"check deve usar quiz kind=lesson, não {kind_of[c]}: {c}")
        ch = check_challenges(d / "challenges.yaml")
        challenges += ch
        used = [c for x in mine for c in x["meta"]["challenges"]]
        for c in ch:
            if used.count(c.get("slug")) != 1:
                err(where, f"desafio {c.get('slug')} deve pertencer a exatamente uma aula")
        by_slug = {c.get("slug"): c for c in ch}
        for x in mine:
            if not any(by_slug.get(c, {}).get("required") for c in x["meta"]["challenges"]):
                err(x["where"], "aula sem desafio obrigatório")
        for c in ch:
            if c.get("runtime") == "local" and c.get("required"):
                err(where, f"{c.get('slug')}: desafio local não pode ser obrigatório, "
                           "pois o navegador não consegue verificá-lo")
        if not any(q.get("kind") == "placement" for q in quizzes):
            warnings.append(f"{where}: sem quiz placement")
        check_project(d / "project.yaml")
        own = {s["slug"] for s in m["skills"]}
        covered = set()
        for f in load(d / "flashcards.yaml").get("flashcards", []):
            wf = f"{d.name}/flashcards#{f.get('slug')}"
            if keys(wf, f, {"slug", "skill", "front", "back"}):
                register("flashcard", f["slug"], wf)
                prose_fields(wf, f["front"], f["back"])
                covered.add(f["skill"])
                flash += 1
        for s in covered - own:
            err(where, f"flashcard com skill de fora: {s}")
        for s in own - covered:
            warnings.append(f"{where}: skill sem flashcard: {s}")
        taught = {s for x in mine for s in x["meta"]["skills"]}
        for s in own - taught:
            warnings.append(f"{where}: skill sem aula ainda: {s}")

    for x in lessons:
        refs(x["where"], x["meta"]["challenges"], "challenge")
        refs(x["where"], [r["slug"] for r in x["meta"]["resources"]], "resource")
    for s in set(registry.get("planned", {})) & set(registry.get("lesson", {})):
        err("outline", f"tópico planejado já tem aula: {s}")
    for s in set(registry.get("resource", {})) - {
            r["slug"] for x in lessons for r in x["meta"]["resources"]}:
        warnings.append(f"recurso não usado em aula: {s}")

    graph = {m["slug"]: m["prerequisites"] for m in modules}
    for m in modules:
        refs(m["slug"], m["prerequisites"], "module")
    cycle = find_cycle(graph)
    if cycle:
        err("grafo", "ciclo: " + " -> ".join(cycle))
    number = {m["slug"]: m["number"] for m in modules}
    if sorted(number.values()) != list(range(1, 17)):
        err("grafo", "os módulos devem ser numerados de 1 a 16")
    for s, pre in graph.items():
        for p in pre:
            if number.get(p, 0) >= number[s]:
                err("grafo", f"{s} depende de módulo de número maior ou igual: {p}")

    cur = load(CUR / "curriculum.yaml")
    keys("curriculum.yaml", cur, {"version", "paths"})
    for p in cur.get("paths", []):
        w = f"curriculum.yaml#{p.get('slug')}"
        if not keys(w, p, {"slug", "title", "description", "modules"}):
            continue
        register("path", p["slug"], w)
        refs(w, p["modules"], "module")
        done = set()
        for s in p["modules"]:
            missing = set(graph.get(s, [])) - done
            if missing:
                err(w, f"{s} aparece sem pré-requisito anterior: {sorted(missing)}")
            done.add(s)

    target_kind = {"module_completed": "module", "module_mastered": "module",
                   "project_submitted": "project"}
    for a in load(CUR / "achievements.yaml").get("achievements", []):
        w = f"achievements#{a.get('slug')}"
        if not keys(w, a, {"slug", "title", "description", "rule"}):
            continue
        register("achievement", a["slug"], w)
        rule = a["rule"]
        if rule.keys() != {"type", "target", "count"} or rule["type"] not in RULES:
            err(w, f"regra inválida: {rule}")
        elif rule["target"] is not None:
            if rule["type"] in target_kind:
                refs(w, [rule["target"]], target_kind[rule["type"]])
            else:
                err(w, "este tipo de regra usa target nulo")

    used_labs = {lab for m in modules for lab in m["labs"]}
    for lab in sorted(labs - used_labs):
        warnings.append(f"lab do contrato sem módulo: {lab}")
    return modules, lessons, challenges, flash


# ---------------------------------------------------------------- execução

CHALLENGE_RUNNER = r'''
import copy, json, math, sys
job = json.load(sys.stdin)

def normal(v):
    """Contrato 2.9: tuplas viram listas; arrays e escalares NumPy viram listas e números."""
    if type(v).__module__.split(".")[0] == "numpy":
        v = v.tolist()
    if isinstance(v, (list, tuple)):
        return [normal(x) for x in v]
    if isinstance(v, dict):
        return {k: normal(x) for k, x in v.items()}
    return v

def same(a, b, tol):
    if isinstance(a, bool) or isinstance(b, bool):
        return type(a) is type(b) and a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        if not (math.isfinite(a) and math.isfinite(b)):
            return False
        return a == b if tol is None else abs(a - b) <= tol
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(same(x, y, tol) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(same(a[k], b[k], tol) for k in a)
    return type(a) is type(b) and a == b

out = []
real, sys.stdout = sys.stdout, sys.stderr
for t in job["tests"]:
    ns = {"__name__": "desafio"}
    try:
        exec(compile(job["code"], "codigo", "exec"), ns)
        got = normal(ns[job["entrypoint"]](*copy.deepcopy(t["args"])))
        ok = same(got, t["expected"], t["tolerance"])
        out.append([t["name"], ok, "" if ok else "obtido %r, esperado %r" % (got, t["expected"])])
    except Exception as e:
        out.append([t["name"], False, "%s: %s" % (type(e).__name__, e)])
json.dump(out, real)
'''

LESSON_RUNNER = r'''
import contextlib, io, json, os, sys, tempfile
blocks = json.load(sys.stdin)
os.chdir(tempfile.mkdtemp())
ns, out = {"__name__": "__main__"}, []
for code in blocks:
    buf, problem = io.StringIO(), ""
    with contextlib.redirect_stdout(buf):
        try:
            exec(compile(code, "bloco", "exec"), ns)
        except BaseException as e:
            problem = "%s: %s" % (type(e).__name__, e)
    out.append([buf.getvalue(), problem])
json.dump(out, sys.stdout)
'''


def run_bash(blocks):
    """Roda em sequência, em pasta temporária, os blocos bash que têm saída esperada."""
    mark = "@@fim-do-bloco@@"
    script = "".join(f"{code}\nprintf '%s\\n' '{mark}'\n" for code in blocks)
    with tempfile.TemporaryDirectory() as home:
        proc = subprocess.run(["bash", "--noprofile", "--norc"], input=script, cwd=home, text=True,
                              stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=60,
                              env={"HOME": home, "PATH": "/usr/bin:/bin", "LC_ALL": "C.UTF-8"})
    return proc.stdout.split(mark + "\n")[:-1]


def run(python, program, payload, timeout=60):
    proc = subprocess.run([python, "-I", "-B", "-c", program], input=json.dumps(payload),
                          capture_output=True, text=True, timeout=timeout)
    if proc.returncode:
        raise RuntimeError(proc.stderr[-800:])
    return json.loads(proc.stdout)


def has_module(python, name, cache={}):
    if name not in cache:
        cache[name] = subprocess.run([python, "-I", "-B", "-c", f"import {name}"],
                                     capture_output=True).returncode == 0
    return cache[name]


def execute(python, lessons, challenges):
    stats = {"tests": 0, "solutions": 0, "blocks": 0, "outputs": 0}
    for c in challenges:
        missing = [p for p in c["packages"] if not has_module(python, p)]
        if missing:
            not_run.append(f"desafio {c['slug']}: falta {', '.join(missing)}")
            continue
        job = {"code": c["reference_solution"], "entrypoint": c["entrypoint"], "tests": c["tests"]}
        for name, ok, msg in run(python, CHALLENGE_RUNNER, job):
            stats["tests"] += 1
            if not ok:
                err(f"desafio {c['slug']}/{name}", msg)
        stats["solutions"] += 1
        # O código inicial também precisa terminar logo: no navegador ele teria timeout.
        try:
            starter = run(python, CHALLENGE_RUNNER, job | {"code": c["starter_code"]}, timeout=10)
        except subprocess.TimeoutExpired:
            err(f"desafio {c['slug']}", "o código inicial passa de 10 segundos")
            continue
        if all(ok for _, ok, _ in starter):
            err(f"desafio {c['slug']}", "o código inicial já passa em todos os testes")
    for x in lessons:
        shell = re.findall(r"^```bash\n(.*?)^```[ \t]*\n(\n*```text\n(.*?)^```)?", x["body"],
                           re.S | re.M)
        checked = [(code, expected) for code, has, expected in shell if has]
        if len(shell) > len(checked):
            not_run.append(f"{len(shell) - len(checked)} blocos bash sem saída em {x['where']}")
        if checked:
            got_all = run_bash([code for code, _ in checked])
            if len(got_all) != len(checked):
                err(x["where"], "blocos bash interrompidos")
            for (code, expected), got in zip(checked, got_all):
                stats["blocks"] += 1
                stats["outputs"] += 1
                if got.rstrip() != expected.rstrip():
                    err(x["where"], f"saída bash diferente ({code.splitlines()[0]}):\n"
                                    f"--- obtido\n{got}--- na aula\n{expected}")
        # Bloco ```text logo após um bloco ```python é a saída esperada dele.
        found = re.findall(r"^```python\n(.*?)^```[ \t]*\n(?:\n*```text\n(.*?)^```)?", x["body"],
                           re.S | re.M)
        runnable = []
        for code, expected in found:
            missing = [p for p in ("pytest", "numpy", "pandas", "requests")
                       if re.search(rf"^\s*(?:import|from) {p}\b", code, re.M)
                       and not has_module(python, p)]
            if missing:
                not_run.append(f"exemplo em {x['where']}: falta {', '.join(missing)}")
                if missing != ["pytest"]:
                    runnable = []
                    break
            else:
                runnable.append((code, expected))
        if not runnable:
            continue
        for (code, expected), (got, problem) in zip(
                runnable, run(python, LESSON_RUNNER, [c for c, _ in runnable])):
            stats["blocks"] += 1
            first = code.strip().splitlines()[0]
            if problem:
                err(x["where"], f"exemplo falhou ({first}): {problem}")
            elif expected:
                stats["outputs"] += 1
                if got.rstrip() != expected.rstrip():
                    err(x["where"], f"saída diferente ({first}):\n--- obtido\n{got}--- na aula\n{expected}")
    return stats


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--python", default=sys.executable, help="interpretador dos exemplos e soluções")
    ap.add_argument("--no-exec", action="store_true", help="não executa código")
    args = ap.parse_args()
    modules, lessons, challenges, flash = check_structure()
    stats = None
    if not args.no_exec and not any(
            ("challenges.yaml" in e or "/lessons/" in e) and ("campo" in e or "YAML" in e)
            for e in errors):
        stats = execute(args.python, lessons, challenges)
    for x in lessons:
        print(f"  {x['words']:5d} palavras  {x['meta']['slug']}")
    print(f"{len(modules)} módulos, {len(lessons)} aulas, {len(registry.get('quiz', {}))} quizzes, "
          f"{len(registry.get('question', {}))} perguntas, {len(challenges)} desafios, "
          f"{flash} flashcards, {len(registry.get('resource', {}))} recursos")
    if stats:
        print("execução: {solutions} soluções, {tests} testes, {blocks} blocos de aula, "
              "{outputs} saídas conferidas".format(**stats))
    else:
        print("execução: NÃO REALIZADA")
    for title, items in (("NÃO EXECUTADO", not_run), ("AVISO", warnings), ("ERRO", errors)):
        for i in items:
            print(f"{title}: {i}")
    print("FALHOU" if errors else "OK")
    return bool(errors)


if __name__ == "__main__":
    sys.exit(main())
