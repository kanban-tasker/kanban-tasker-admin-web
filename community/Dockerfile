FROM node:24-bookworm AS build
WORKDIR /build
COPY package.json yarn.lock .yarnrc.yml ./
RUN corepack enable && YARN_ENABLE_SCRIPTS=false yarn install --immutable
COPY . .
RUN yarn build
RUN chmod -R a+rX /build/dist

FROM nginxinc/nginx-unprivileged:stable-alpine
COPY --chmod=0644 community/site.conf /etc/nginx/conf.d/default.conf
COPY --from=build /build/dist /usr/share/nginx/html
COPY --chmod=0644 ARTWORK.md /usr/share/nginx/html/
USER 101
RUN --network=none test -r /etc/nginx/conf.d/default.conf && test -r /usr/share/nginx/html/index.html
EXPOSE 8080
