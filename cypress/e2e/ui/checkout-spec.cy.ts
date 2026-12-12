describe("Demo Blaze UI Tests", () => {
  beforeEach(() => {
    cy.visit("https://www.demoblaze.com/");
  });

  it("first test", () => {
    cy.get("#cat").should("have.text", "CATEGORIES");
  });

  it("test a full E2E checkout process", () => {
    const alertStub = cy.stub();
    cy.on("window:alert", alertStub);

    // 1. create an account

    // spies
    cy.intercept("POST", "https://api.demoblaze.com/signup").as("signup");

    // tests
    cy.get("#signin2").click();
    const username = `testuser_${crypto.randomUUID().slice(0, 8)}`;
    const password = "password";
    cy.get("#sign-username").type(username).should("have.value", username);
    cy.get("#sign-password").type(password).should("have.value", password);
    cy.get(
      "#signInModal > .modal-dialog > .modal-content > .modal-footer > .btn-primary",
    )
      .contains("Sign up")
      .click();

    cy.wait("@signup")
      .its("response.statusCode")
      .should("eq", 200)
      .then(() => expect(alertStub).to.be.calledWith("Sign up successful."));

    alertStub.resetHistory();

    // 2. login
    //spies
    cy.intercept("POST", "https://api.demoblaze.com/login").as("login");

    cy.get("#login2").click();
    cy.get("#loginusername").type(username).should("have.value", username);
    cy.get("#loginpassword").type(password).should("have.value", password);
    cy.get(
      "#logInModal > .modal-dialog > .modal-content > .modal-footer > .btn-primary",
    )
      .contains("Log in")
      .click();

    cy.wait("@login").its("response.statusCode").should("eq", 200);

    cy.get("#nameofuser").should("contain.text", username);

    // 3. put any 3 items into basket

    //spies
    cy.intercept("POST", "https://api.demoblaze.com/bycat").as("bycat");
    cy.intercept("POST", "https://api.demoblaze.com/check").as("check");
    cy.intercept("POST", "https://api.demoblaze.com/view").as("view");
    cy.intercept("POST", "https://api.demoblaze.com/addtocart").as("addtocart");
    cy.intercept("GET", "https://api.demoblaze.com/entries").as("home");

    // add an a phone to cart
    cy.get(`[onclick="byCat('phone')"]`).click();
    cy.wait("@bycat").its("response.statusCode").should("eq", 200);
    cy.get("#tbodyid").contains("Iphone 6 32gb").click();
    cy.wait("@check").its("response.statusCode").should("eq", 200);
    cy.wait("@view").its("response.statusCode").should("eq", 200);

    const prices: Record<string, number> = {};

    cy.get(".price-container")
      .should("contain.text", "$")
      .invoke("text")
      .then((rawText) => {
        prices["p1"] = Number(rawText.match(/\$(\d+)/)?.[1]);
      });

    cy.get("#tbodyid a.btn").click();
    cy.wait("@addtocart")
      .its("response.statusCode")
      .should("eq", 200)
      .then(() => expect(alertStub).to.be.calledWith("Product added."));

    cy.get("#nava").click();

    // add an a laptop to cart
    cy.get(`[onclick="byCat('notebook')"]`).click();
    cy.wait("@bycat").its("response.statusCode").should("eq", 200);
    cy.get("#tbodyid").contains("MacBook air").click();
    cy.wait("@check").its("response.statusCode").should("eq", 200);
    // cy.wait("@view").its("response.statusCode").should("eq", 200);

    cy.get(".price-container")
      .should("contain.text", "$")
      .invoke("text")
      .then((rawText) => {
        prices["p2"] = Number(rawText.match(/\$(\d+)/)?.[1]);
      });

    cy.get("#tbodyid a.btn").click();
    cy.wait("@addtocart")
      .its("response.statusCode")
      .should("eq", 200)
      .then(() => expect(alertStub).to.be.calledWith("Product added."));

    cy.get("#nava").click();

    // add an a monitor to cart
    cy.get(`[onclick="byCat('monitor')"]`).click();
    cy.wait("@bycat").its("response.statusCode").should("eq", 200);
    cy.get("#tbodyid").contains("Apple monitor 24").click();
    cy.wait("@check").its("response.statusCode").should("eq", 200);
    cy.wait("@view").its("response.statusCode").should("eq", 200);

    cy.get(".price-container")
      .should("contain.text", "$")
      .invoke("text")
      .then((rawText) => {
        cy.log(rawText);
        prices["p3"] = Number(rawText.match(/\$(\d+)/)?.[1]);
      });

    cy.get("#tbodyid a.btn").click();
    cy.wait("@addtocart")
      .its("response.statusCode")
      .should("eq", 200)
      .then(() => expect(alertStub).to.be.calledWith("Product added."));

    cy.get("#nava").click();

    // 4. verify the sum
    // spies
    cy.intercept("POST", "https://api.demoblaze.com/viewcart").as("viewcart");

    cy.get("#cartur").click();
    cy.wait("@check").its("response.statusCode").should("eq", 200);
    cy.wait("@view").its("response.statusCode").should("eq", 200);
    cy.wait("@viewcart").its("response.statusCode").should("eq", 200);

    cy.then(() => {
      const sumBefore = prices["p1"] + prices["p2"] + prices["p3"];
      cy.log(sumBefore.toString());
      cy.get("#totalp").should("have.text", sumBefore.toString());
    });

    // 5. remove one item
    cy.intercept("POST", "https://api.demoblaze.com/deleteitem").as(
      "deleteitem",
    );
    // todo: make the delete button dependant on name
    cy.get("#tbodyid > :nth-child(1) > :nth-child(4) > a")
      .contains("Delete")
      .click();

    cy.wait("@deleteitem").its("response.statusCode").should("eq", 200);

    // 6. verify the sum
    cy.then(() => {
      const sumAfter = prices["p1"] + prices["p2"];
      cy.get("#totalp").should("have.text", sumAfter.toString());
    });

    // 7. place the order
    cy.get(".col-lg-1 > .btn").contains("Place Order").click();
  });
});
