import {render,screen,fireEvent} from "@testing-library/react";
import {it,expect} from "vitest";
import Wealth from "./Wealth";
it("keeps examples separate and respects the exact threshold",()=>{
 render(<Wealth/>);
 fireEvent.click(screen.getByText("Try example"));
 expect(screen.getByRole("status")).toHaveTextContent("IDR 5,000,000");
 fireEvent.click(screen.getByText("Use my figures"));
 expect(screen.getByLabelText("Savings")).toHaveValue("");
 const set=(label:string,value:string)=>fireEvent.change(screen.getByLabelText(label),{target:{value}});
 set("Gold price per gram","2000000");
 set("Savings","170000000");
 expect(screen.getByRole("status")).toHaveTextContent("IDR 4,250,000");
 set("Eligible debts","1");
 expect(screen.getByRole("status")).toHaveTextContent("Below nisab");
 set("Eligible debts","-3");
 expect(screen.getByRole("status")).not.toHaveTextContent("Below nisab");
});
