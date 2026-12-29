FROM node:24-bookworm AS build
WORKDIR /build
COPY package.json yarn.lock .yarnrc.yml ./
RUN corepack enable && yarn install --immutable
COPY . .
RUN yarn build

FROM nginxinc/nginx-unprivileged:stable-alpine
COPY community/site.conf /etc/nginx/conf.d/default.conf
COPY --from=build /build/dist /usr/share/nginx/html
COPY LICENSE.txt THIRD_PARTY_LICENSES.txt THIRD_PARTY_NOTICES.md /usr/share/nginx/html/
USER 101
EXPOSE 8080
