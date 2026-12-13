---
slug: apis-http-e-json
title: "APIs HTTP: programas que conversam pela rede"
order: 15
objective: Ler uma troca HTTP, consumir uma API com tempo limite e tratamento de falhas, e decidir quando repetir uma requisição é seguro.
estimated_minutes: 65
required: true
skills: [integracao-com-apis]
labs: []
challenges: [plano-de-tentativas, cliente-de-servidor-local]
resources:
  - slug: mdn-http-visao-geral
    sections: "Aspectos básicos do HTTP, Fluxo HTTP e Mensagens HTTP"
    why: "Visão geral em português, com o formato das mensagens."
  - slug: mdn-http-status
    sections: "Respostas bem-sucedidas, Respostas de erro do cliente e Respostas de erro do servidor"
    why: "Consulta para saber o que cada código quer dizer."
  - slug: requests-inicio-rapido
    sections: "Make a Request, Passing Parameters In URLs, JSON Response Content, Response Status Codes, Timeouts e Errors and Exceptions"
    why: "Guia da biblioteca mais comum para isso, depois que você entendeu o mecanismo com a biblioteca padrão."
---

## Intuição

Você manda uma carta a uma repartição. No envelope, o endereço. Dentro, um formulário: o que você quer, quem você
é, os dados necessários. Dias depois chega a resposta, com um carimbo. "Deferido." "Faltou um documento." "Estamos
fechados por pane no sistema."

HTTP é esse correio. O seu programa manda uma **requisição** e recebe uma **resposta** com um carimbo numérico. A
repartição não se lembra de você entre uma carta e outra, portanto cada carta precisa conter tudo.

O carimbo diz **de quem é o problema**, e isso define o que fazer. Se faltou um documento, reenviar a mesma carta é
perda de tempo: corrija. Se o sistema caiu, espere e mande de novo.

Agora a pergunta que separa amadores de profissionais. Você mandou a carta e **não veio resposta**. Ela se perdeu
na ida, ou o pedido foi atendido e a resposta se perdeu na volta? Não dá para saber. Se o pedido era "me informe o
saldo", mande outra sem medo. Se era "transfira cem reais", a segunda carta pode transferir de novo.

Modelos de linguagem hospedados são acessados exatamente assim: uma requisição com texto, uma resposta com texto,
um custo por chamada e falhas ocasionais.

## Explicação técnica

### A requisição

| Parte | Exemplo | Papel |
|---|---|---|
| método | `POST` | a intenção |
| URL | `https://api.exemplo.com/v1/textos?limite=2` | o recurso, com parâmetros depois de `?` |
| cabeçalhos | `Content-Type: application/json` | formato, identidade, preferências |
| corpo | `{"texto": "olá"}` | os dados, quando há |

Os métodos comuns: `GET` lê, `POST` cria ou executa, `PUT` substitui, `PATCH` altera em parte, `DELETE` remove.

Um método é **idempotente** quando repetir a requisição deixa o servidor no mesmo estado que fazê-la uma vez. Pela
especificação, `GET`, `PUT` e `DELETE` são idempotentes, e `POST` não é.

### A resposta

| Faixa | Significado | O que fazer |
|---|---|---|
| 2xx | deu certo | usar o resultado |
| 3xx | está em outro lugar | em geral, o cliente segue sozinho |
| 4xx | o pedido tem problema | corrigir, **não** repetir igual |
| 5xx | o servidor falhou | esperar e talvez repetir |

Exceção importante: **429** significa "pedidos demais". É um 4xx, mas se resolve esperando. O cabeçalho
`Retry-After`, quando presente, diz quanto.

Outros que você verá: 400 pedido malformado, 401 sem identificação, 403 sem permissão, 404 não existe, 422 dados
inválidos, 503 indisponível.

### JSON no caminho

Pela rede passam bytes. Na ida, `json.dumps(dados).encode("utf-8")`; na volta, `json.loads(corpo)`. JSON não tem
datas nem tuplas: combine um formato de texto para datas e espere listas no lugar de tuplas. E a resposta é **dado
externo**, portanto valide-a na fronteira, como na aula 6.

### Tempo limite

Sem `timeout`, uma chamada pode esperar indefinidamente por um servidor que não responde, e o seu programa trava
junto. Toda chamada de rede tem limite.

### Repetir com educação

Se mil clientes repetem no mesmo segundo, derrubam de novo um servidor que tentava levantar. Use **espera
exponencial**: 1, 2, 4, 8 segundos, com um teto, um número máximo de tentativas e um pouco de acaso para
dessincronizar os clientes. Repita apenas falhas temporárias e operações seguras de repetir. Para `POST`, algumas
APIs aceitam uma **chave de idempotência**: um código único por pedido, que faz o servidor reconhecer a repetição.

::check{question="http-repetir-ou-corrigir"}

## Exemplos práticos

Vamos ver os dois lados. O programa abaixo, para rodar no seu computador, sobe um servidor minúsculo em uma porta
livre da própria máquina. Nada sai para a internet.

```python
import json, threading
from http.server import BaseHTTPRequestHandler, HTTPServer

class Servidor(BaseHTTPRequestHandler):
    def responder(self, status, dados):
        corpo = json.dumps(dados).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def do_GET(self):
        if self.path == "/saude":
            self.responder(200, {"ok": True})
        else:
            self.responder(404, {"erro": "recurso não encontrado"})

    def do_POST(self):
        tamanho = int(self.headers.get("Content-Length", 0))
        pedido = json.loads(self.rfile.read(tamanho))
        if not isinstance(pedido.get("texto"), str):
            self.responder(422, {"erro": "campo 'texto' ausente"})
        else:
            self.responder(200, {"palavras": len(pedido["texto"].split())})

    def log_message(self, *args):
        pass

servidor = HTTPServer(("127.0.0.1", 0), Servidor)
threading.Thread(target=servidor.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{servidor.server_port}"
print("no ar:", base.startswith("http://127.0.0.1:"))
```

```text
no ar: True
```

Agora o cliente. `urlopen` levanta `HTTPError` nos códigos 4xx e 5xx, e essa exceção também carrega a resposta:

```python
import urllib.error, urllib.request

def chamar(metodo, url, dados=None, limite=3.0):
    """Devolve (status, corpo interpretado)."""
    corpo = None if dados is None else json.dumps(dados).encode("utf-8")
    pedido = urllib.request.Request(
        url, data=corpo, method=metodo, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(pedido, timeout=limite) as resposta:
            return resposta.status, json.loads(resposta.read())
    except urllib.error.HTTPError as erro:
        with erro:
            return erro.code, json.loads(erro.read())

print(chamar("GET", base + "/saude"))
print(chamar("GET", base + "/nada"))
print(chamar("POST", base + "/contar", {"texto": "redes neurais aprendem"}))
print(chamar("POST", base + "/contar", {"frase": "oi"}))
servidor.shutdown()
servidor.server_close()
```

```text
(200, {'ok': True})
(404, {'erro': 'recurso não encontrado'})
(200, {'palavras': 3})
(422, {'erro': "campo 'texto' ausente"})
```

Três histórias diferentes: sucesso, recurso inexistente e pedido inválido. Uma quarta é não haver resposta alguma,
que aparece como `URLError` ou `TimeoutError`.

Separe a **decisão** da rede e ela fica testável sem servidor:

```python
def deve_repetir(metodo, status):
    """status None significa que nenhuma resposta chegou."""
    if status == 429:
        return True
    temporaria = status is None or status in (502, 503, 504)
    return temporaria and metodo in ("GET", "PUT", "DELETE")

esperas = [min(30, 2 ** tentativa) for tentativa in range(7)]
print(esperas)
for caso in [("GET", 503), ("POST", None), ("POST", 429), ("GET", 404)]:
    print(caso, deve_repetir(*caso))
```

```text
[1, 2, 4, 8, 16, 30, 30]
('GET', 503) True
('POST', None) False
('POST', 429) True
('GET', 404) False
```

O `POST` com 429 pode ser repetido porque o servidor avisou que **não** processou. O `POST` sem resposta, não: talvez
tenha sido processado.

Sobre chaves de acesso: leia de variáveis de ambiente, com `os.environ["CHAVE_API"]`, e envie no cabeçalho indicado
pela documentação, em geral `Authorization`. Nunca na URL, que fica em registros e históricos.

## Erros comuns

- **Chamada sem `timeout`.** Funciona por meses e um dia trava o processo inteiro.
- **Usar a resposta sem olhar o status.** A página de erro é interpretada como dado, e a falha surge longe dali.
- **Repetir qualquer erro.** Um 401 repetido cem vezes continua 401 e pode bloquear a sua conta.
- **Repetir `POST` depois de perder a resposta.** Pode criar em dobro, ou cobrar em dobro.
- **Chave no código ou no repositório.** Robôs vasculham repositórios públicos. Se vazou, revogue.
- **Montar a URL colando texto.** Espaços e acentos quebram o endereço. Use `urllib.parse.urlencode`.
- **Esquecer a paginação.** A API devolveu 100 itens porque esse é o tamanho da página, e não porque só havia 100.

## Resumo

HTTP é uma troca de requisição e resposta sem memória entre elas. O método declara a intenção, e o status diz de quem
é o problema: 4xx pede correção, 5xx e 429 pedem espera. Repetir é seguro quando a operação é idempotente ou quando o
servidor avisou que não a processou. Toda chamada tem tempo limite, toda resposta é validada, toda chave fica fora do
código. Separando a decisão do transporte, a lógica de falhas pode ser testada sem rede.

Os dados chegaram. Muitas vezes eles formam uma tabela, e há uma ferramenta feita para isso.
