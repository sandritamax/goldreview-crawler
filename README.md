<div align="center">

<a href="https://tourreview.com/" target="_blank" title="Go to the Gowebly CLI website"><img width="700px" alt="gowebly logo" src="./assets/logo.png"></a>

<a name="readme-top"></a>

# Tour Review Crawler

**Tour Review** _crawler_ service. It is a service dedicated to the client, specialized in scraping data from several pages in order to obtain and store the reviews of the tours.

<br>

![NPM][npm_version]
![Coverage][coverage]
![License][license]
![Version][version]

<br>
<br>

<h3> Created by </h3>
<a href="https://tourreview.com" target="_blank" title="Go to the Gowebly CLI website"><img alt="gowebly logo" src="./assets/logo.png" width="200"></a>

</div>

## ✨ Features

- **Multi-module** repository, it has different modules that work separately, such as:
  - **Parser**
  - **Crawler**
  - **Orchestrator**
  - **Commons**
  - **Api-Gateway**
- The main library, mostly used for scraping, is **Puppeteer**.
- **Jest** is being used to create unit tests in order to provide the highest efficiency and quality
- **LocalStack** has been used for pre-deployment testing on _AWS_
- We are using **Docker** to perform the _MySQL_ database simulation

## ⚡️ Run project

### Prerequisites:

- **NPM** version `20.11.0`
- [**Docker**](https://www.docker.com/products/docker-desktop/) installed
- [**MySQL Workbench**](https://dev.mysql.com/downloads/workbench/) (optional)
- [**Postman**](https://www.postman.com/downloads/) (optional)

### Start

```bash
npm install
```

---

### 🖥️ Api Gateway

To run the **_Api-Gateway_** module you need to execute the following command:

```bash
npm start
```

That's it! 🔥 The service is now available on port 3000 to start making requests.
**http://localhost:3000**

<br>

> [!NOTE]
> To easily test the endpoints you can use [**Postman**](https://www.postman.com/downloads/) 📤 and perform the queries from there.

<br>

---

<br>

### 💾 Crawler service

To test the crawler service we are using integration tests.

The available crawling sites are:

- **TripAdvisor**
- **Viator**
- **Klook**
- **Musement**
- **Civitatis**
- **Expedia**
- **Google**
- **GetYourGuide**
- **Tiqets**

To run an integration test for a site you must execute the command:

<br>

> [!WARNING]
> To run the integration tests in your local environment you must first have a google chrome instance open listening on port 9222. To open port 9222 you can read [here](#chrome-debug-mode)

<br>

> [!NOTE]
> replace _site_ by the site you wish to test described in the list detailed above.

<br>

```bash
npm test (site)
```

<div align="right">

[&nwarr; Back to top](#tour-review-crawler)

</div>

## 🧪 Integration test

The integration test are located in inside [**📁 integration test**](./test/crawler/integration) folder. To run each one you need follow the next steps:

1. Open your **🐋 Docker Desktop** 
2. Lift the docker image with the next command:
```cmd
docker-compose up
```
3. Open the **🐬 MySQL Workbench** and set the new connection with the required configuration describen in [**📝 local env file**](./common/config/environments/env.yml) (In the **DB** section)
4. Run the integration test, for example:
``` cmd
npx jest test/crawler/integration/integration-headout.test.js
```

Following these steps you will see the information in the database, both the reviews in the **review** table and the event status in the **event_status** table

### Modifications

If you need you can modify the ✉️ event to test.

First you have to go to event craeation inside the test file and there modify the attributes.

The event creating looks like this:

```javascript
const event = {
  type: EventType.SITE,
  site: {
    source: HEADOUT,
    stream_id:1,
    tour_id: 1,
    company_id: 1,
    url: "https://www.headout.com/combos/combo-summit-one-vanderbilt-empire-state-building-tickets-e-28954/",
    history: HistoryType.TOTAL
  }
}
```

In this object you can modify the `url`, `stream_id` or `history`

## 📄 Aditional information

### Proxy

the proxy is listening in the

```bash
node ./proxy/http-proxy.js
```

<br>

### Chrome Debug mode

#### Chrome Debug mode windows

```bash
chrome.exe --remote-debugging-port=9222
```

or

```bash
cd C:/Program Files/Google/Chrome/Application chrome.exe --remote-debugging-port=9222
```

#### Chrome Debug mode mac

```bash
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222
```

<br>

### Virtual Machine

Currently the integration tests are executed by calling a Lambda function that opens a Puppeteer instance in a VM configured for the **development** environment.

<br>

<div align="right">

[&nwarr; Back to top](#tour-review-crawler)

</div>

<!-- Links -->

[coverage]: https://img.shields.io/badge/database-MySQL-green
[npm_version]: https://img.shields.io/badge/NODE-20.11.0-blue
[version]: https://img.shields.io/badge/version-1.0.0-orange
[license]: https://img.shields.io/badge/lisence-ISC-blue
