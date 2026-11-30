# AGENTS.md — Reglas de trabajo para Antigravity (agy)

## 1. Principio rector
- SPEC.md es la fuente unica de verdad. Leelo completo antes de proponer o escribir codigo.
- El usuario quiere entender el 100% del proyecto. Prioriza codigo claro, directo y sin sobre-ingenieria.

## 2. Flujo obligatorio (paso a paso)
1. Trabaja estrictamente de a UN hito chico por vez.
2. Antes de crear o editar archivos en un hito, anuncia brevemente que vas a tocar.
3. Frena al terminar cada hito y espera confirmacion del usuario para que revise con git diff, pruebe y haga commit.

## 3. Restricciones tecnicas (Que NO hacer)
- NO implementes nada de la Fase 2 todavia.
- NO uses ORMs (ni Prisma, ni Sequelize, ni TypeORM). Usa mysql2/promise con SQL directo y prepared statements (?).
- NO agregues endpoints DELETE sobre workout_sessions ni set_logs (historial inmutable).
- NO instales dependencias fuera de SPEC.md sin consultar primero.
- NO uses any en TypeScript; defini interfaces limpias en src/types/.
- NO agregues Docker ni configuraciones exclusivas de VPS.

## 4. Convenciones
- Codigo, SQL y endpoints en ingles.
- Textos visibles en UI y mensajes de error amigables en espanol argentino.
- Capas del backend: routes -> controllers (Zod + HTTP) -> services (logica + SQL).

## 5. Cierre obligatorio de cada hito
Al terminar cada paso, responde siempre con:
1. Archivos tocados: lista exacta.
2. Que hace cada uno: 1 o 2 lineas simples por archivo.
3. Como probarlo: comando exacto para verificarlo en Ubuntu.

