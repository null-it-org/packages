FROM linuxserver/openssh-server

RUN apk update && apk add file

ADD ./ssh_key.pub /public_key

ENV PUBLIC_KEY_FILE=/public_key
ENV LOG_STDOUT=true

EXPOSE 2222
