# Alexia Palmas Nail Designer — ativação da agenda

## Arquivos principais
- `index.html`: site público.
- `booking.js`: consulta disponibilidade e confirma reservas no Supabase.
- `admin.html`: painel administrativo privado.
- `supabase/agenda-publica.sql`: funções e política necessárias para reservas públicas.

## Ativação obrigatória no Supabase
1. Abra o projeto **alexia-palmas-agenda**.
2. Entre em **SQL Editor**.
3. Abra o arquivo `supabase/agenda-publica.sql` deste repositório, copie todo o conteúdo e execute.
4. Confirme que aparece **Success**.

Esse SQL libera a leitura apenas dos serviços ativos, permite consultar horários livres sem revelar dados de clientes e cria a reserva no servidor com verificação de conflito.

## Login administrativo
Acesse `/admin.html` depois de publicar o site. Entre com o e-mail autorizado no Supabase Auth. A senha é a que foi definida ao criar esse usuário; não está gravada no repositório.

## Publicação
No GitHub, habilite GitHub Pages para a branch `main`, pasta `/ (root)`. Depois o site público fica na raiz e o painel em `/admin.html`.

## Antes de divulgar
Faça reservas de teste em datas futuras, confira bloqueio de almoço/domingo, tente duas reservas no mesmo horário e teste login administrativo. A confirmação automática depende da execução do SQL acima.

## Segurança e limites atuais
A chave publishable do Supabase é usada no navegador e depende das políticas RLS. Nunca coloque senha do banco, chave `service_role` ou segredo privado no HTML. O painel usa autenticação Supabase e verifica a tabela `admin_profiles`.
