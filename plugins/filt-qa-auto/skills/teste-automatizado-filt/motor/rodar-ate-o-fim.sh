#!/bin/bash
# Roda a suíte até o fim, sem pausa: se o motor interromper (AT lento, timeout, rede), espera e retoma do caso que bloqueou.
# uso (na pasta automacao da tarefa): FILT_QA_TAREFA=NMTZ-XXXX bash <plugin>/motor/rodar-ate-o-fim.sh suite.js [caso-inicial]
# Caso que bloquear 3 vezes seguidas é pulado e listado no fim como não testado.
SUITE=${1:-suite.js}
M="$(cd "$(dirname "$0")" && pwd)/executar.js"
mapfile -t IDS < <(node "$M" "$SUITE" --listar 2>/dev/null | awk '/^[A-Za-z0-9]+ +[A-Z]/{print $1}')
ATUAL=${2:-${IDS[0]}}; TENT=0; ULT=""; PULADOS=""
while true; do
  LOG="rodada-laco-$ATUAL.log"
  node "$M" "$SUITE" --de "$ATUAL" > "$LOG" 2>&1
  if ! grep -q "Interrompido" "$LOG"; then echo "FIM: suíte concluída (de $ATUAL). Pulados:$PULADOS"; break; fi
  B=$(grep -E "^⛔ BLOQUEADO" "$LOG" | head -1 | awk '{print $3}')
  [ -z "$B" ] && B=$ATUAL
  if [ "$B" == "$ULT" ]; then TENT=$((TENT+1)); else TENT=1; fi
  ULT=$B
  echo "$(date +%H:%M) interrompido no $B (tentativa $TENT)"
  if [ $TENT -ge 3 ]; then
    PULADOS="$PULADOS $B"; NEXT=""
    for i in "${!IDS[@]}"; do [ "${IDS[$i]}" == "$B" ] && NEXT="${IDS[$((i+1))]}"; done
    [ -z "$NEXT" ] && { echo "FIM: último caso bloqueado. Pulados:$PULADOS"; break; }
    ATUAL=$NEXT; TENT=0; ULT=""
  else
    ATUAL=$B; sleep 90
  fi
done
