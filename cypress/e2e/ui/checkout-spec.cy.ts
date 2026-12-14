describe("Demo Blaze UI Tests", () => {
  beforeEach(() => {
    cy.intercept("GET", "https://api.demoblaze.com/entries").as("home");

    cy.intercept("POST", "https://api.demoblaze.com/signup").as("signup");
    cy.intercept("POST", "https://api.demoblaze.com/login").as("login");
    cy.intercept("POST", "https://api.demoblaze.com/bycat").as("bycat");
    cy.intercept("POST", "https://api.demoblaze.com/addtocart").as("addtocart");
    cy.intercept("POST", "https://api.demoblaze.com/viewcart").as("viewcart");
    cy.intercept("POST", "https://api.demoblaze.com/deleteitem").as(
      "deleteitem",
    );
    cy.intercept("POST", "https://api.demoblaze.com/deletecart").as(
      "deletecart",
    );
    cy.intercept("POST", "https://api.demoblaze.com/pagination").as(
      "pagination",
    );
    cy.visit("https://www.demoblaze.com/");
    cy.wait("@home").its("response.body.Items").as("initialItems");
  });

  it("test a full E2E checkout process", () => {
    // stub for alerts
    const alertStub = cy.stub();
    cy.on("window:alert", alertStub);

    // 1. create an account
    const username = `testuser_${crypto.randomUUID().slice(0, 8)}`;
    const password = "password";

    cy.get("#signin2").click();

    cy.get("#signInModal")
      .should("be.visible")
      .should("have.class", "show")
      .wait(DEFAULT_WAIT_TIME)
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
    cy.get("#login2").click();
    cy.get("#logInModal")
      .should("be.visible")
      .should("have.class", "show")
      .wait(DEFAULT_WAIT_TIME)
      .within(() => {
        cy.get("#loginusername").type(username).should("have.value", username);
        cy.get("#loginpassword").type(password).should("have.value", password);
        cy.get("button").contains("Log in").click();
      });

    cy.wait("@login").its("response.statusCode").should("eq", 200);
    cy.get("#nameofuser").should("contain.text", username);

    // 3. put any 3 items into basket
    cy.intercept("POST", "https://api.demoblaze.com/check").as("check");
    cy.intercept("POST", "https://api.demoblaze.com/view").as("view");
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

    // add an laptop to cart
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

    // add an monitor to cart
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

    // 4. verify the sum
    cy.get("#cartur").click();
    cy.wait("@check").its("response.statusCode").should("eq", 200);
    cy.wait("@view").its("response.statusCode").should("eq", 200);
    cy.wait("@viewcart").its("response.statusCode").should("eq", 200);

    cy.then(() => {
      const sumBefore = prices["p1"] + prices["p2"] + prices["p3"];
      cy.log(String(sumBefore));
      cy.get("#totalp").should("have.text", String(sumBefore));
    });

    // 5. remove one item
    cy.contains("#tbodyid tr", "Apple monitor 24")
      .contains("a", "Delete")
      .click();

    cy.wait("@deleteitem").its("response.statusCode").should("eq", 200);

    // 6. verify the sum
    cy.get("#tbodyid tr").should("have.length", 2);
    cy.then(() => {
      const sumAfter = prices["p1"] + prices["p2"];
      cy.get("#totalp").should("have.text", String(sumAfter));
    });

    // 7. place the order
    cy.get("button").contains("Place Order").click();

    fillInTheOrderForm(testorder);

    cy.get("#orderModal button").contains("Purchase").click();

    cy.wait("@deletecart").its("response.statusCode").should("eq", 200);

    cy.get(".sweet-alert > h2").should(
      "have.text",
      "Thank you for your purchase!",
    );
    cy.then(() => {
      const sumAfter = prices["p1"] + prices["p2"];
      cy.get(".lead")
        .should("contain.text", testorder.name)
        .and("contain.text", `${String(sumAfter)} USD`);
    });
    cy.get(".sweet-alert .confirm").click();
  });

  it("items by category should not intersect", () => {
    const allItemIds: number[] = [];
    cy.get<DemoBlazeItem[]>("@initialItems").then((items: DemoBlazeItem[]) => {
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
        idsForEachCat.length,
      );

      // completeness
      expect(
        [...uniqueCatIds].sort((a, b) => a - b),
        "each category contains exact same items as the homepage",
      ).to.deep.equal(allItemIds.sort((a, b) => a - b));
    });
  });

  it("fails if name or card are not filled in", () => {
    // stub for alerts
    const alertStub = cy.stub();
    cy.on("window:alert", alertStub);
    cy.intercept("POST", "https://api.demoblaze.com/check").as("check");
    cy.intercept("POST", "https://api.demoblaze.com/view").as("view");
    cy.get("#tbodyid").contains("Samsung galaxy s6").click();

    cy.get(".col-sm-12 > .btn").contains("Add to cart").click();
    cy.wait("@addtocart")
      .its("response.statusCode")
      .should("eq", 200)
      .then(() => {
        // for the guest user, for some reason,
        // the alert message is `Product added` instead of `Product added.` with a dot at the end.
        expect(alertStub).to.be.calledOnceWith("Product added");
        alertStub.resetHistory();
      });

    cy.get("#cartur").click();
    cy.wait("@viewcart").its("response.statusCode").should("eq", 200);

    cy.get("button").contains("Place Order").click();

    // don't type anything
    // BUG-002: one can type empty spaces as name and card, i.e. "   " and the form accepts the purchase
    // BUG-003: there is no validation done on card number
    cy.get("#orderModal").should("be.visible").should("have.class", "show");

    cy.get("#orderModal button").contains("Purchase").click();

    cy.wrap(alertStub)
      .should(
        "have.been.calledOnceWith",
        "Please fill out Name and Creditcard.",
      )
      .then(() => alertStub.resetHistory());
    cy.get(".sweet-alert").should("not.exist");
    cy.get("#orderModal").should("be.visible");

    // type only name
    cy.get("#orderModal")
      .should("be.visible")
      .should("have.class", "show")
      .within(() => {
        cy.get("#name").type("QA Tester").should("have.value", "QA Tester");
      });

    cy.get("#orderModal button").contains("Purchase").click();
    cy.wrap(alertStub)
      .should(
        "have.been.calledOnceWith",
        "Please fill out Name and Creditcard.",
      )
      .then(() => alertStub.resetHistory());

    cy.get(".sweet-alert").should("not.exist");
    cy.get("#orderModal").should("be.visible");

    // type only card info
    cy.get("#orderModal")
      .should("be.visible")
      .should("have.class", "show")
      .within(() => {
        cy.get("#name").clear();
        cy.get("#card")
          .type("1547 4891 8962 4981")
          .should("have.value", "1547 4891 8962 4981");
      });

    cy.get("#orderModal button").contains("Purchase").click();
    cy.wrap(alertStub)
      .should(
        "have.been.calledOnceWith",
        "Please fill out Name and Creditcard.",
      )
      .then(() => alertStub.resetHistory());
    cy.get(".sweet-alert").should("not.exist");
    cy.get("#orderModal").should("be.visible");
  });

  it("fails to login with wrong password or non-existing user", () => {
    // stub for alerts
    const alertStub = cy.stub();
    cy.on("window:alert", alertStub);

    // 1. create an account
    const username = `testuser_${crypto.randomUUID().slice(0, 8)}`;
    const password = "password";

    cy.get("#signin2").click();
    cy.get("#signInModal")
      .should("be.visible")
      .should("have.class", "show")
      .wait(DEFAULT_WAIT_TIME)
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

    // 2. login with wrong username
    cy.get("#login2").click();

    cy.get("#logInModal")
      .should("be.visible")
      .should("have.class", "show")
      .wait(DEFAULT_WAIT_TIME)
      .within(() => {
        cy.get("#loginusername")
          .type(`${username}_wrong`)
          .should("have.value", `${username}_wrong`);
        cy.get("#loginpassword").type(password).should("have.value", password);
        cy.get("button").contains("Log in").click();
      });

    cy.wait("@login").its("response.statusCode").should("eq", 200);
    cy.wrap(alertStub)
      .should("have.been.calledOnceWith", "User does not exist.")
      .then(() => alertStub.resetHistory());

    // 3. login with wrong password
    cy.get("#logInModal")
      .should("be.visible")
      .should("have.class", "show")
      .within(() => {
        cy.get("#loginusername")
          .clear()
          .type(username)
          .should("have.value", username);
        cy.get("#loginpassword")
          .clear()
          .type(`${password}_wrong`)
          .should("have.value", `${password}_wrong`);
        cy.get("button").contains("Log in").click();
      });

    cy.wait("@login").its("response.statusCode").should("eq", 200);
    cy.wrap(alertStub)
      .should("have.been.calledOnceWith", "Wrong password.")
      .then(() => alertStub.resetHistory());
  });

  it("fails to sign up if user already exists", () => {
    // stub for alerts
    const alertStub = cy.stub();
    cy.on("window:alert", alertStub);

    // 1. create an account
    const username = `testuser_${crypto.randomUUID().slice(0, 8)}`;
    const password = "password";

    cy.get("#signin2").click();
    cy.get("#signInModal")
      .should("be.visible")
      .should("have.class", "show")
      .wait(DEFAULT_WAIT_TIME)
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

    cy.wait(DEFAULT_WAIT_TIME);
    // 2. try to create an account with the same username
    cy.get("#signin2").click();
    cy.get("#signInModal")
      .should("be.visible")
      .should("have.class", "show")
      .wait(DEFAULT_WAIT_TIME)
      .within(() => {
        cy.get("#sign-username")
          .clear()
          .type(username)
          .should("have.value", username);
        cy.get("#sign-password")
          .clear()
          .type(password)
          .should("have.value", password);
        cy.get("button").contains("Sign up").click();

        cy.wait("@signup").then(() => {
          expect(alertStub).to.be.calledWith("This user already exist.");
          alertStub.resetHistory();
        });
      });
  });

  it("loads images correctly", () => {
    cy.get<DemoBlazeItem[]>("@initialItems").then((items: DemoBlazeItem[]) => {
      expect(items.length > 0).to.be.true;
      cy.log(`Loaded ${items.length} items`);
      assertImagesLoadCorrectly(items);
    });
    cy.get("#next2").should("be.visible").click();
    cy.wait("@pagination")
      .its("response.body.Items")
      .then((items: DemoBlazeItem[]) => {
        expect(items.length > 0).to.be.true;
        cy.log(`Loaded ${items.length} items`);
        assertImagesLoadCorrectly(items);
      });

    // assert there are no more next pages
    cy.get("#next2").should("not.be.visible");
  });

  it("carousel advances and wraps around cleanly", () => {
    const carousel = "#carouselExampleIndicators";

    // pause auto-cycle
    cy.get(carousel).trigger("mouseenter");

    const slideTo = (control: "next" | "prev", expectedIndex: number) => {
      cy.get(
        `${carousel} .carousel-item-next, ${carousel} .carousel-item-prev`,
      ).should("not.exist");

      cy.get(`${carousel} .carousel-control-${control}`).click();

      // wait for the transition to complete
      cy.get(`${carousel} .carousel-item`)
        .eq(expectedIndex)
        .should("have.class", "active");
      cy.get(
        `${carousel} .carousel-item-next, ${carousel} .carousel-item-prev`,
      ).should("not.exist");

      // verify matching indicator and visible slide image
      cy.get(`${carousel} .carousel-indicators li`)
        .eq(expectedIndex)
        .should("have.class", "active");
      cy.get(`${carousel} .carousel-item.active img`).should("be.visible");
    };

    // Start on slide 0, cycle forward through all 3 slides and wrap back to 0
    cy.get(`${carousel} .carousel-item`).eq(0).should("have.class", "active");
    slideTo("next", 1);
    slideTo("next", 2);
    slideTo("next", 0);

    // Cycle backward and verify wrap-around to slide 2
    slideTo("prev", 2);
  });

  // BUG-001: allows an empty order purchase
  it.skip("BUG-001: should not allow to place an empty order", () => {
    cy.get("#cartur").click();
    cy.wait("@viewcart").its("response.statusCode").should("eq", 200);

    cy.get("button").contains("Place Order").click();
    fillInTheOrderForm(testorder);
    cy.get("#orderModal button").contains("Purchase").click();

    // expected behavior: either the submit button should be disabled or it should not succeed.
    cy.get(".sweet-alert > h2").should("not.exist");
  });
});

function fillInTheOrderForm(someOrder: Order = testorder) {
  cy.get("#orderModal")
    .should("be.visible")
    .should("have.class", "show")
    .wait(DEFAULT_WAIT_TIME)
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

function assertImagesLoadCorrectly(expectedItems: DemoBlazeItem[]) {
  expect(expectedItems).not.to.be.empty;

  // make sure the cards are loaded
  cy.get("#tbodyid .card-title")
    .first()
    .should("contain.text", expectedItems[0].title);

  cy.get("#tbodyid .card-img-top")
    .should("have.length", expectedItems.length)
    .each(($img) => {
      cy.wrap($img)
        .should("be.visible")
        .and(($el) => {
          const img = $el[0] as HTMLImageElement;
          expect(img.getAttribute("src"), "image has src").to.be.a("string").and
            .not.empty;
          expect(img.complete, "image finished loading").to.be.true;
          expect(img.naturalWidth, "image rendered").to.be.greaterThan(0);
        });
    });
}

type Order = typeof testorder;

// needed to make sure a window/modal renders first before we start typing
const DEFAULT_WAIT_TIME = 500;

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
