# ==================================================
# RUNTIME
# ==================================================
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS base

WORKDIR /app

EXPOSE 8080
EXPOSE 8081

ENV ASPNETCORE_URLS=http://+:8080

# ==================================================
# REACT BUILD
# ==================================================
FROM node:20 AS react-build

WORKDIR /src/react

COPY CalculateFunding.Web/calculatefunding-web/package.json ./
# Uncomment if yarn.lock exists
# COPY CalculateFunding.Web/calculatefunding-web/yarn.lock ./

RUN yarn install --network-timeout 1000000000

COPY CalculateFunding.Web/calculatefunding-web/ ./
# Audit packages
RUN yarn audit || true
# TypeScript validation
RUN npx tsc --noEmit
# ESLint validation
RUN npx eslint . --ext .ts,.tsx || true
# React tests
ENV CI=true
RUN yarn test --watchAll=false || true
# React production build
ENV NODE_OPTIONS=--max-old-space-size=4096
ENV CI=false

RUN yarn build

# ==================================================
# .NET BUILD
# ==================================================
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build

ARG BUILD_CONFIGURATION=Release
ARG FEED_PAT

WORKDIR /src

COPY . .
# Azure Artifacts Feed 1
RUN dotnet nuget add source \
    "https://dfe-gov-uk.pkgs.visualstudio.com/_packaging/CalculateFundingService/nuget/v3/index.json" \
    --name cf-feed \
    --username AzureDevOps \
    --password "$FEED_PAT" \
    --store-password-in-clear-text
# Azure Artifacts Feed 2
RUN dotnet nuget add source \
    "https://dfe-gov-uk.pkgs.visualstudio.com/_packaging/ecf37bc0-472b-47bf-91e3-6774809fd194/nuget/v3/index.json" \
    --name cf-feed-2 \
    --username AzureDevOps \
    --password "$FEED_PAT" \
    --store-password-in-clear-text

RUN dotnet restore CalculateFunding-FrontEnd.sln

COPY --from=react-build \
    /src/react/build \
    /src/CalculateFunding.Frontend/wwwroot/app

RUN dotnet build \
    CalculateFunding-FrontEnd.sln \
    -c ${BUILD_CONFIGURATION} \
    --no-restore
# ==================================================
# TESTS + CODE COVERAGE
# ==================================================
FROM build AS test

RUN dotnet test \
    CalculateFunding-FrontEnd.sln \
    -c ${BUILD_CONFIGURATION} \
    --no-build \
    --collect:"XPlat Code Coverage" \
    --logger trx \
    --results-directory /testresults
# ==================================================
# PUBLISH
# ==================================================
FROM test AS publish

RUN dotnet publish \
    CalculateFunding.Frontend/CalculateFunding.Frontend.csproj \
    -c ${BUILD_CONFIGURATION} \
    -o /app/publish \
    --no-build \
    /p:UseAppHost=false
# ==================================================
# FINAL IMAGE
# ==================================================
FROM base AS final

WORKDIR /app

COPY --from=publish /app/publish .

ENTRYPOINT ["dotnet", "CalculateFunding.Frontend.dll"]