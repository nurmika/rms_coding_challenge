describe("Simple Books API Tests", () => {
  const baseUrl = "https://simple-books-api.click";
  let accessToken = "";
  let registeredEmail = "";

  before(() => {
    registeredEmail = `qa_${crypto.randomUUID().slice(0, 13)}@example.com`;

    cy.request("POST", `${baseUrl}/api-clients/`, {
      clientName: "Cypress QA",
      clientEmail: registeredEmail,
    }).then((res) => {
      expect(res.status).to.eq(201);
      expect(res.body.accessToken).to.be.a("string").and.not.be.empty;
      accessToken = res.body.accessToken;
    });
  });

  it("rejects duplicate email registration", () => {
    cy.request({
      method: "POST",
      url: `${baseUrl}/api-clients/`,
      body: {
        clientName: "Cypress QA",
        clientEmail: registeredEmail,
      },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(409);
    });
  });

  it("rejects unauthenticated requests to protected endpoints", () => {
    let availableBookId: number;

    // 1. fetch all books and pick any available book ID
    cy.request<Book[]>(`${baseUrl}/books`).then((res) => {
      const availableBook = res.body.find((book) => book.available);
      expect(availableBook).to.exist;
      availableBookId = availableBook!.id;
    });

    // 2. try to make an order without auth
    cy.then(() => {
      cy.request({
        method: "POST",
        url: `${baseUrl}/orders/`,
        body: {
          bookId: availableBookId,
          customerName: "QA Tester",
        },
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status).to.be.eq(401);
      });
    });

    // 3. try to get all orders
    cy.then(() => {
      cy.request({
        method: "GET",
        url: `${baseUrl}/orders`,
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status).to.be.eq(401);
      });
    });
  });

  it("verify API liveliness", () => {
    cy.request(`${baseUrl}/status`).then((res) => {
      expect(res).property("status").to.eq(200);
      expect(res).property("body").to.contain({
        status: "OK",
      });
    });
  });

  it("verify full book catalog", () => {
    cy.request<Book[]>(`${baseUrl}/books`).then((res) => {
      expect(res.status).to.eq(200);
      expect(res.headers["content-type"]).to.include("application/json");
      expect(res.body).to.be.an("array").and.not.be.empty;

      res.body.forEach((book) => {
        expect(book).to.include.all.keys("id", "name", "type", "available");
        expect(book.id).to.be.a("number").and.greaterThan(0);
        expect(book.name).to.be.a("string").and.not.be.empty;
        expect(book.type).to.be.oneOf(["fiction", "non-fiction"]);
        expect(book.available).to.be.a("boolean");
      });

      const allIds = res.body.map((book) => book.id);
      expect(allIds.length, "book IDs must be unique").to.eq(
        new Set(allIds).size,
      );
    });
  });

  it("verify book details", () => {
    let bookId: number;

    cy.request<Book[]>(`${baseUrl}/books`).then((res) => {
      bookId = res.body.at(0)!.id;
    });
    cy.then(() => {
      cy.request<BookDetails>(`${baseUrl}/books/${bookId}`).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.headers["content-type"]).to.include("application/json");
        expect(res.body).to.be.not.undefined;

        expect(res.body).to.include.all.keys(
          "id",
          "available",
          "timestamp",
          "created",
          "name",
          "current-stock",
          "price",
          "author",
          "type",
        );
        expect(res.body.id).eq(bookId);
        expect(res.body.available).to.be.a("boolean");
        expect(res.body.timestamp).to.be.a("number");
        expect(res.body.author).to.be.a("string").and.not.be.empty;
        expect(res.body.created).to.be.a("string").and.not.be.empty;
        expect(res.body.name).to.be.a("string").and.not.be.empty;
        expect(res.body["current-stock"]).to.be.at.least(0);
        expect(res.body.price).to.be.greaterThan(0);
        expect(res.body.type).to.be.oneOf(["fiction", "non-fiction"]);
        if (res.body.isbn !== undefined) {
          expect(res.body.isbn).to.be.a("string").and.not.be.empty;
        }
      });
    });
  });

  it("verify /books query parameters", () => {
    cy.request<Book[]>(`${baseUrl}/books?type=fiction`).then((res) => {
      expect(res.body).to.be.an("array").and.not.to.be.empty;
      res.body.forEach((book) => {
        expect(book.type).to.be.eq("fiction");
      });
    });

    const limit = 2;
    cy.request(`${baseUrl}/books?limit=${limit}`).then((res) => {
      expect(res.body.length).to.eq(limit);
    });

    cy.request({
      url: `${baseUrl}/books?type=invalidType`,
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(400);
    });

    cy.request({
      url: `${baseUrl}/books?limit=25`,
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(400);
    });
  });

  it("verify a full order cycle", () => {
    const authHeader = { Authorization: `Bearer ${accessToken}` };
    const customerName = "QA Tester";
    const updatedCustomerName = "QA Tester Patched";

    let availableBookId: number;
    let orderId: string;

    // 1. fetch all books and pick any available book ID
    cy.request<Book[]>(`${baseUrl}/books`).then((res) => {
      const availableBook = res.body.find((book) => book.available);
      expect(availableBook).to.exist;
      availableBookId = availableBook!.id;
    });

    // 2. make an order
    cy.then(() => {
      cy.request({
        method: "POST",
        url: `${baseUrl}/orders/`,
        headers: authHeader,
        body: {
          bookId: availableBookId,
          customerName: customerName,
        },
      }).then((res) => {
        expect(res.status).to.be.eq(201);
        expect(res.body.created).to.be.true;
        expect(res.body.orderId).to.be.a("string").and.not.to.be.empty;
        orderId = res.body.orderId;
      });
    });

    // 3. fetch all orders of the authenticated user
    cy.then(() => {
      cy.request({
        method: "GET",
        url: `${baseUrl}/orders`,
        headers: authHeader,
      }).then((res) => {
        expect(res.status).to.be.eq(200);
        expect(res.body).to.be.an("array").and.have.length(1);
        expect(res.body[0].id).to.be.eq(orderId);
      });
    });

    // 4. fetch the order by order ID
    cy.then(() => {
      cy.request({
        method: "GET",
        url: `${baseUrl}/orders/${orderId}`,
        headers: authHeader,
      }).then((res) => {
        expect(res.status).to.be.eq(200);
        expect(res.body.id).to.be.eq(orderId);
        expect(res.body.bookId).to.be.eq(availableBookId);
        expect(res.body.customerName).to.be.eq(customerName);
        expect(res.body.quantity).to.be.eq(1);
      });
    });

    // 5. Update the order (change the customer name)
    cy.then(() => {
      cy.request({
        method: "PATCH",
        url: `${baseUrl}/orders/${orderId}`,
        headers: authHeader,
        body: {
          customerName: updatedCustomerName,
        },
      }).then((res) => {
        expect(res.status).to.be.eq(204);
      });
    });

    // 6. verify the order was updated
    cy.then(() => {
      cy.request({
        method: "GET",
        url: `${baseUrl}/orders/${orderId}`,
        headers: authHeader,
      }).then((res) => {
        expect(res.status).to.be.eq(200);
        expect(res.body.id).to.be.eq(orderId);
        expect(res.body.bookId).to.be.eq(availableBookId);
        expect(res.body.customerName).to.be.eq(updatedCustomerName);
        expect(res.body.quantity).to.be.eq(1);
      });
    });

    // 7. delete the order
    cy.then(() => {
      cy.request({
        method: "DELETE",
        url: `${baseUrl}/orders/${orderId}`,
        headers: authHeader,
      }).then((res) => {
        expect(res.status).to.be.eq(204);
      });
    });

    // 8. confirm order is deleted
    cy.then(() => {
      cy.request({
        method: "GET",
        url: `${baseUrl}/orders/${orderId}`,
        headers: authHeader,
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status).to.be.eq(404);
      });
    });
  });

  it("fails to fetch a non-existing book", () => {
    cy.request({
      method: "GET",
      url: `${baseUrl}/books/999999`,
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(404);
    });
  });

  it("fails to order an out of stock book", () => {
    const authHeader = { Authorization: `Bearer ${accessToken}` };
    const customerName = "QA Tester";

    let outOfStockBookId: number;

    // 1. fetch all books and pick any UNavailable book ID (out of stock)
    cy.request<Book[]>(`${baseUrl}/books`).then((res) => {
      const outOfStockBook = res.body.find((book) => !book.available);
      expect(outOfStockBook).to.exist;
      outOfStockBookId = outOfStockBook!.id;
    });

    // 2. try to make an order of that book
    cy.then(() => {
      cy.request({
        method: "POST",
        url: `${baseUrl}/orders/`,
        headers: authHeader,
        body: {
          bookId: outOfStockBookId,
          customerName: customerName,
        },
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status).to.be.eq(404);
        expect(res.body.error).to.be.eq(
          "This book is not in stock. Try again later.",
        );
      });
    });
  });

  it("fails to use valid token of a different user", () => {
    // second user
    const registeredEmail2 = `qa_${crypto.randomUUID().slice(0, 13)}@example.com`;
    let accessToken2 = "";

    cy.request("POST", `${baseUrl}/api-clients/`, {
      clientName: "Cypress QA 2",
      clientEmail: registeredEmail2,
    }).then((res) => {
      expect(res.status).to.eq(201);
      expect(res.body.accessToken).to.be.a("string").and.not.be.empty;
      accessToken2 = res.body.accessToken;
    });

    let orderId: string;

    // place an order for the second user
    cy.then(() => {
      const authHeader2 = { Authorization: `Bearer ${accessToken2}` };
      cy.request({
        method: "POST",
        url: `${baseUrl}/orders/`,
        headers: authHeader2,
        body: {
          bookId: 1,
          customerName: "QA Tester",
        },
      }).then((res) => {
        expect(res.status).to.be.eq(201);
        expect(res.body.created).to.be.true;
        expect(res.body.orderId).to.be.a("string").and.not.to.be.empty;
        orderId = res.body.orderId;
      });
    });

    // try to access the order of second user with the first user (defined in before)
    const authHeader = { Authorization: `Bearer ${accessToken}` };
    cy.then(() => {
      cy.request({
        method: "GET",
        url: `${baseUrl}/orders/${orderId}`,
        headers: authHeader,
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status).to.be.eq(404);
      });
    });
  });
});

interface Book {
  id: number;
  name: string;
  type: string;
  available: boolean;
}

interface BookDetails extends Book {
  timestamp: number;
  created: string;
  isbn?: string;
  "current-stock": number;
  price: number;
  author: string;
}
