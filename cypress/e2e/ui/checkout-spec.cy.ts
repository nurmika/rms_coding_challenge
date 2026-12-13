describe("Demo Blaze UI Tests", () => {
  beforeEach(() => {
    cy.visit("https://www.demoblaze.com/");
  });

  it("test a full E2E checkout process", () => {
    // stub for alerts
    const alertStub = cy.stub();
    cy.on("window:alert", alertStub);

    // 1. create an account
    cy.intercept("POST", "https://api.demoblaze.com/signup").as("signup");

    const username = `testuser_${crypto.randomUUID().slice(0, 8)}`;
    const password = "password";

    cy.get("#signin2").click();

    cy.get("#signInModal")
      .should("be.visible")
      .should("have.class", "show")
      .within(() => {
        cy.get("#sign-username").type(username).should("have.value", username);
        cy.get("#sign-password").type(password).should("have.value", password);
        cy.get("button").contains("Sign up").click();

        cy.wait("@signup")
          .its("response.statusCode")
          .should("eq", 200)
          .then(() => {
            expect(alertStub).to.be.calledWith("Sign up successful.");
            alertStub.resetHistory();
          });
      });

    // 2. login
    cy.intercept("POST", "https://api.demoblaze.com/login").as("login");

    cy.get("#login2").click();
    cy.get("#logInModal")
      .should("be.visible")
      .should("have.class", "show")
      .within(() => {
        cy.get("#loginusername").type(username).should("have.value", username);
        cy.get("#loginpassword").type(password).should("have.value", password);
        cy.get("button").contains("Log in").click();
      });

    cy.wait("@login").its("response.statusCode").should("eq", 200);
    cy.get("#nameofuser").should("contain.text", username);

    // 3. put any 3 items into basket
    cy.intercept("POST", "https://api.demoblaze.com/bycat").as("bycat");
    cy.intercept("POST", "https://api.demoblaze.com/check").as("check");
    cy.intercept("POST", "https://api.demoblaze.com/view").as("view");
    cy.intercept("POST", "https://api.demoblaze.com/addtocart").as("addtocart");
    cy.intercept("GET", "https://api.demoblaze.com/entries").as("home");

    // add a phone to cart
    cy.get(`[onclick="byCat('phone')"]`).click();
    cy.wait("@bycat").its("response.statusCode").should("eq", 200);
    cy.get("#tbodyid").contains("Iphone 6 32gb").click();
    cy.wait("@check").its("response.statusCode").should("eq", 200);
    cy.wait("@view").its("response.statusCode").should("eq", 200);

    // store the prices for further control
    const prices: Record<string, number> = {};

    cy.get(".price-container")
      .should("contain.text", "$")
      .invoke("text")
      .then((rawText) => {
        prices["p1"] = Number(rawText.match(/\$(\d+)/)?.[1]);
      });

    cy.get(".col-sm-12 > .btn").contains("Add to cart").click();
    cy.wait("@addtocart")
      .its("response.statusCode")
      .should("eq", 200)
      .then(() => {
        expect(alertStub).to.be.calledWith("Product added.");
        alertStub.resetHistory();
      });

    cy.get("#nava").click();
    cy.wait("@home").its("response.statusCode").should("eq", 200);

    // add an a laptop to cart
    cy.get(`[onclick="byCat('notebook')"]`).click();
    cy.wait("@bycat").its("response.statusCode").should("eq", 200);
    cy.get("#tbodyid").contains("MacBook air").click();
    cy.wait("@check").its("response.statusCode").should("eq", 200);
    cy.wait("@view").its("response.statusCode").should("eq", 200);

    cy.get(".price-container")
      .should("contain.text", "$")
      .invoke("text")
      .then((rawText) => {
        prices["p2"] = Number(rawText.match(/\$(\d+)/)?.[1]);
      });

    cy.get(".col-sm-12 > .btn").contains("Add to cart").click();
    cy.wait("@addtocart")
      .its("response.statusCode")
      .should("eq", 200)
      .then(() => {
        expect(alertStub).to.be.calledWith("Product added.");
        alertStub.resetHistory();
      });

    cy.get("#nava").click();
    cy.wait("@home").its("response.statusCode").should("eq", 200);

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

    cy.get(".col-sm-12 > .btn").contains("Add to cart").click();
    cy.wait("@addtocart")
      .its("response.statusCode")
      .should("eq", 200)
      .then(() => {
        expect(alertStub).to.be.calledWith("Product added.");
        alertStub.resetHistory();
      });

    cy.get("#nava").click();
    cy.wait("@home").its("response.statusCode").should("eq", 200);

    // 4. verify the sum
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

    cy.contains("#tbodyid tr", "Apple monitor 24")
      .contains("a", "Delete")
      .click();

    cy.wait("@deleteitem").its("response.statusCode").should("eq", 200);

    // 6. verify the sum
    cy.get("#tbodyid tr").should("have.length", 2);
    cy.then(() => {
      const sumAfter = prices["p1"] + prices["p2"];
      cy.get("#totalp").should("have.text", sumAfter.toString());
    });

    // 7. place the order
    cy.intercept("POST", "https://api.demoblaze.com/deletecart").as(
      "deletecart",
    );

    cy.get("button").contains("Place Order").click();

    fillInTheOrderForm(testorder);

    cy.get("#orderModal button").contains("Purchase").click();

    cy.wait("@deletecart").its("response.statusCode").should("eq", 200);

    cy.get(".sweet-alert > h2").should(
      "have.text",
      "Thank you for your purchase!",
    );
    cy.get(".sweet-alert .confirm").click();
  });

  it("items by category should not intersect", () => {
    cy.intercept("GET", "https://api.demoblaze.com/entries").as("home");
    cy.intercept("POST", "https://api.demoblaze.com/pagination").as(
      "pagination",
    );
    cy.intercept("POST", "https://api.demoblaze.com/bycat").as("bycat");

    const allItemIds: number[] = [];
    cy.wait("@home")
      .its("response.body.Items")
      .then((items: DemoBlazeItem[]) => {
        expect(items.length > 0).to.be.true;
        cy.log(`Loaded ${items.length} items`);
        items.forEach((item) => allItemIds.push(item.id));
      });
    cy.get("#next2").should("be.visible").click();
    cy.wait("@pagination")
      .its("response.body.Items")
      .then((items: DemoBlazeItem[]) => {
        expect(items.length > 0).to.be.true;
        cy.log(`Loaded ${items.length} items`);
        items.forEach((item) => allItemIds.push(item.id));
      });

    // assert there are no more next pages
    cy.get("#next2").should("not.be.visible");
    const cats = ["phone", "notebook", "monitor"];
    const idsForEachCat: number[] = [];
    cats.forEach((cat) => {
      cy.get(`[onclick="byCat('${cat}')"]`).click();

      cy.wait("@bycat")
        .its("response.body.Items")
        .then((items: DemoBlazeItem[]) => {
          expect(items.length > 0).to.be.true;
          cy.log(`Loaded ${items.length} items`);
          items.forEach((item) => idsForEachCat.push(item.id));
        });
    });

    cy.then(() => {
      const uniqueCatIds = new Set(idsForEachCat);

      // uniqueness
      expect(uniqueCatIds.size, "categories should not intersect").to.eq(
        allItemIds.length,
      );

      // completeness
      expect(
        [...uniqueCatIds].sort(),
        "each category contains exact same items as the homepage",
      ).to.deep.equal(allItemIds.sort());
    });
  });

  it("fail if name or card are filled in", () => {});

  it("loads images correctly", () => {});

  it.skip("BUG-001: should not allow to place an empty order", () => {
    cy.intercept("POST", "https://api.demoblaze.com/check").as("check");
    cy.intercept("POST", "https://api.demoblaze.com/view").as("view");
    cy.intercept("POST", "https://api.demoblaze.com/viewcart").as("viewcart");

    cy.get("#cartur").click();
    cy.wait("@viewcart").its("response.statusCode").should("eq", 200);

    cy.get("button").contains("Place Order").click();
    fillInTheOrderForm(testorder);
    cy.get("#orderModal button").contains("Purchase").click();

    // expected behavior: either the submit button should be disabled or it should not succeed.
    cy.get("#orderModal button").contains("Purchase").click();
    cy.get(".sweet-alert > h2").should("not.exist");
  });
});

function fillInTheOrderForm(someOrder: Order = testorder) {
  cy.get("#orderModal")
    .should("be.visible")
    .should("have.class", "show")
    .wait(500)
    .within(() => {
      cy.get("#name").type(someOrder.name).should("have.value", someOrder.name);
      cy.get("#country")
        .type(someOrder.country)
        .should("have.value", someOrder.country);
      cy.get("#city").type(someOrder.city).should("have.value", someOrder.city);
      cy.get("#card").type(someOrder.card).should("have.value", someOrder.card);
      cy.get("#month")
        .type(someOrder.month)
        .should("have.value", someOrder.month);
      cy.get("#year").type(someOrder.year).should("have.value", someOrder.year);
    });
}
type Order = typeof testorder;

const testorder = {
  name: "QA Tester",
  country: "Germany",
  city: "Hamburg",
  card: "1562 8619 4892 7896",
  month: "12",
  year: "2026",
};

interface DemoBlazeItem {
  id: number;
  title: string;
  cat: string;
  price: number;
}
