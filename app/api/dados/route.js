import { usuarioDaSessao } from "../../../lib/sessao";
import { carregarDevolucoes } from "../../../lib/devolucoes";
import { versaoDe, dataIso } from "../../../lib/versao";

export const dynamic = "force-dynamic";

//  ?versao=xxx  -> se nada mudou desde essa versão, devolve só { naoMudou: true } (economiza tráfego)
//  ?de=aaaa-mm-dd&ate=aaaa-mm-dd -> só as devoluções do período (usado pelos Indicadores do Controle)
export async function GET(req) {
  if (!(await usuarioDaSessao())) return Response.json({ erro: "Faça login." }, { status: 401 });
  try {
    const u = new URL(req.url).searchParams;
    const dados = await carregarDevolucoes({ fresco: u.get("fresco") === "1" });
    const de = u.get("de"), ate = u.get("ate");
    if (de && ate) {
      const dentro = (s) => { const d = dataIso(s); return d && d >= de && d <= ate; };
      return Response.json({ linhas: (dados.linhas || []).filter((l) => dentro(l.dt_entrada) || dentro(l.dt_entrega) || dentro(l.dt_saida)) });
    }
    // a versão ignora o horário da leitura (senão "mudava" toda vez e baixava tudo de novo)
    const { atualizadoEm, ...semHora } = dados;
    const versao = versaoDe(semHora);
    if (u.get("versao") === versao) return Response.json({ naoMudou: true, versao, atualizadoEm });
    return Response.json({ ...dados, versao });
  } catch (e) {
    return Response.json({ erro: e.message }, { status: 500 });
  }
}
